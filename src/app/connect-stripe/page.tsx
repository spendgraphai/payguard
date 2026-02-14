"use client";

import Link from "next/link";
import { Shield, Zap, Lock, CheckCircle, ArrowRight, ExternalLink } from "lucide-react";

export default function ConnectStripePage() {
  const stripeConnectUrl = process.env.NEXT_PUBLIC_STRIPE_CONNECT_URL || "#";

  return (
    <div className="min-h-screen">
      <nav className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">Pay<span className="text-primary">Guard</span></span>
          </Link>
          <Link href="/dashboard" className="rounded-lg bg-muted px-4 py-2 text-sm font-medium hover:bg-muted/80 transition">
            Back to Dashboard
          </Link>
        </div>
      </nav>

      <section className="max-w-2xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-6">
            <Zap className="h-3.5 w-3.5" />
            One-click setup
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Connect your Stripe account</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Connect Stripe to scan your subscription data and see your real revenue leakage. Takes about a minute.
          </p>
        </div>

        <div className="rounded-xl border bg-card p-10 space-y-8">
          <div className="text-center">
            <a
              href={stripeConnectUrl}
              className="inline-flex items-center gap-2 rounded-lg bg-[#635bff] px-8 py-4 text-lg font-semibold text-white hover:bg-[#5851db] transition"
            >
              <ExternalLink className="h-5 w-5" />
              Connect Stripe to run a free scan
            </a>
            <p className="mt-3 text-sm text-muted-foreground">
              Read-only access. Takes about a minute. You can disconnect anytime.
            </p>
          </div>

          <div className="border-t pt-8 space-y-4">
            <h3 className="font-semibold text-center mb-6">What PayGuard can and cannot do</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-success flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" /> Can do
                </h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>Read subscription & invoice data</li>
                  <li>View customer payment methods</li>
                  <li>Retry failed invoices</li>
                  <li>Monitor trial expirations</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-destructive flex items-center gap-2">
                  <Lock className="h-4 w-4" /> Cannot do
                </h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>Charge customers new amounts</li>
                  <li>Issue refunds</li>
                  <li>Modify subscription prices</li>
                  <li>Access raw card numbers</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>
            By connecting, you agree to our{" "}
            <a href="#" className="text-primary hover:underline">Terms of Service</a> and{" "}
            <a href="#" className="text-primary hover:underline">Privacy Policy</a>.
          </p>
        </div>
      </section>
    </div>
  );
}
