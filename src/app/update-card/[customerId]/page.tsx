"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { Shield, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

function CardForm({
  customerId,
  clientSecret,
}: {
  customerId: string;
  clientSecret: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [status, setStatus] = useState<"idle" | "processing" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setStatus("processing");
    setErrorMessage("");

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    try {
      // Confirm the SetupIntent
      const { setupIntent, error } = await stripe.confirmCardSetup(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
          },
        }
      );

      if (error) {
        setStatus("error");
        setErrorMessage(error.message || "Failed to verify card");
        return;
      }

      if (setupIntent?.payment_method) {
        // Set as default payment method
        const res = await fetch("/api/update-payment-method", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId,
            paymentMethodId: setupIntent.payment_method,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update payment method");
        }

        setStatus("success");
      }
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  };

  if (status === "success") {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-6">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Card updated successfully!</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Your new payment method has been saved. Any pending payments will be
          retried automatically with your updated card.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Card details</label>
        <CardElement
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: "#0f172a",
                fontFamily: "system-ui, -apple-system, sans-serif",
                "::placeholder": {
                  color: "#94a3b8",
                },
              },
              invalid: {
                color: "#ef4444",
              },
            },
          }}
        />
      </div>

      {status === "error" && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-4">
          <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700">{errorMessage}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || status === "processing"}
        className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {status === "processing" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          "Update Payment Method"
        )}
      </button>

      <p className="text-xs text-center text-muted-foreground">
        Your card details are securely processed by Stripe. We never store your
        full card number.
      </p>
    </form>
  );
}

export default function UpdateCardPage() {
  const params = useParams();
  const customerId = params.customerId as string;
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initSetup = useCallback(async () => {
    try {
      const res = await fetch("/api/create-setup-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to initialize");
      }

      const data = await res.json();
      setClientSecret(data.clientSecret);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    if (customerId) {
      initSetup();
    }
  }, [customerId, initSetup]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <nav className="border-b bg-card">
        <div className="max-w-lg mx-auto px-6 h-16 flex items-center justify-center">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold tracking-tight">
              Pay<span className="text-primary">Guard</span>
            </span>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="rounded-xl border bg-card p-8 shadow-sm">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold tracking-tight">
                Update your payment method
              </h1>
              <p className="text-muted-foreground mt-2 text-sm">
                Enter your new card details below to keep your subscription
                active.
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="font-semibold mb-2">Unable to load</p>
                <p className="text-sm text-muted-foreground">{error}</p>
                <button
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    initSetup();
                  }}
                  className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
                >
                  Try Again
                </button>
              </div>
            ) : clientSecret ? (
              <Elements stripe={stripePromise}>
                <CardForm
                  customerId={customerId}
                  clientSecret={clientSecret}
                />
              </Elements>
            ) : null}
          </div>

          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              Secured by Stripe &bull; 256-bit encryption
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
