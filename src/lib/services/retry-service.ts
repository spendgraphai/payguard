import { supabaseAdmin } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { RETRY_DELAYS_HOURS, MAX_RETRY_ATTEMPTS } from "@/lib/constants";
import type { PaymentRetry } from "@/types/database";

/**
 * Schedule a payment retry for a failed invoice.
 */
export async function scheduleRetry(params: {
  customerId: string;
  stripeInvoiceId: string;
}) {
  // Check if already scheduled
  const { data: existing } = await supabaseAdmin
    .from("payment_retries")
    .select("id")
    .eq("stripe_invoice_id", params.stripeInvoiceId)
    .in("status", ["pending", "retrying"])
    .single();

  if (existing) {
    console.log(
      `Retry already scheduled for invoice ${params.stripeInvoiceId}`
    );
    return;
  }

  const nextRetryAt = new Date(
    Date.now() + RETRY_DELAYS_HOURS[0] * 60 * 60 * 1000
  ).toISOString();

  const { error } = await supabaseAdmin.from("payment_retries").insert({
    customer_id: params.customerId,
    stripe_invoice_id: params.stripeInvoiceId,
    status: "pending",
    attempts: 0,
    max_attempts: MAX_RETRY_ATTEMPTS,
    next_retry_at: nextRetryAt,
  });

  if (error) throw new Error(`Failed to schedule retry: ${error.message}`);
}

/**
 * Cancel active retries for an invoice (e.g., after payment succeeded).
 */
export async function cancelRetries(stripeInvoiceId: string) {
  const { error } = await supabaseAdmin
    .from("payment_retries")
    .update({ status: "succeeded" })
    .eq("stripe_invoice_id", stripeInvoiceId)
    .in("status", ["pending", "retrying"]);

  if (error) console.error("Failed to cancel retries:", error.message);
}

/**
 * Process due payment retries (called by cron).
 */
export async function processPaymentRetries(): Promise<{
  attempted: number;
  succeeded: number;
  failed: number;
  exhausted: number;
  errors: string[];
}> {
  const now = new Date().toISOString();

  const { data: dueRetries, error } = await supabaseAdmin
    .from("payment_retries")
    .select("*")
    .in("status", ["pending", "retrying"])
    .lte("next_retry_at", now)
    .order("next_retry_at", { ascending: true })
    .limit(20);

  if (error) throw new Error(`Failed to fetch retries: ${error.message}`);
  if (!dueRetries || dueRetries.length === 0) {
    return { attempted: 0, succeeded: 0, failed: 0, exhausted: 0, errors: [] };
  }

  let succeeded = 0;
  let failed = 0;
  let exhausted = 0;
  const errors: string[] = [];

  for (const retry of dueRetries as PaymentRetry[]) {
    const attempt = retry.attempts + 1;

    try {
      // Attempt to pay the invoice via Stripe
      await stripe.invoices.pay(retry.stripe_invoice_id);

      // Success! Mark as succeeded
      await supabaseAdmin
        .from("payment_retries")
        .update({
          status: "succeeded",
          attempts: attempt,
          last_error: null,
        })
        .eq("id", retry.id);

      succeeded++;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Unknown error";

      if (attempt >= retry.max_attempts) {
        // Exhausted all retries
        await supabaseAdmin
          .from("payment_retries")
          .update({
            status: "exhausted",
            attempts: attempt,
            last_error: errMsg,
            next_retry_at: null,
          })
          .eq("id", retry.id);

        exhausted++;
      } else {
        // Schedule next retry with exponential backoff
        const delayHours =
          RETRY_DELAYS_HOURS[attempt] ||
          RETRY_DELAYS_HOURS[RETRY_DELAYS_HOURS.length - 1];
        const nextRetryAt = new Date(
          Date.now() + delayHours * 60 * 60 * 1000
        ).toISOString();

        await supabaseAdmin
          .from("payment_retries")
          .update({
            status: "retrying",
            attempts: attempt,
            last_error: errMsg,
            next_retry_at: nextRetryAt,
          })
          .eq("id", retry.id);

        failed++;
      }

      errors.push(`Invoice ${retry.stripe_invoice_id}: ${errMsg}`);
    }
  }

  return {
    attempted: dueRetries.length,
    succeeded,
    failed,
    exhausted,
    errors,
  };
}

/**
 * Get retry stats for the dashboard.
 */
export async function getRetryStats() {
  const { data, error } = await supabaseAdmin
    .from("payment_retries")
    .select("status, attempts, created_at");

  if (error) throw new Error(`Failed to fetch retry stats: ${error.message}`);

  const all = (data || []) as Array<{
    status: string;
    attempts: number;
    created_at: string;
  }>;

  return {
    total: all.length,
    pending: all.filter(
      (r) => r.status === "pending" || r.status === "retrying"
    ).length,
    succeeded: all.filter((r) => r.status === "succeeded").length,
    exhausted: all.filter((r) => r.status === "exhausted").length,
    recoveryRate:
      all.length > 0
        ? Math.round(
            (all.filter((r) => r.status === "succeeded").length / all.length) *
              100
          )
        : 0,
  };
}

/**
 * Get recent retries.
 */
export async function getRecentRetries(limit = 50) {
  const { data, error } = await supabaseAdmin
    .from("payment_retries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch retries: ${error.message}`);
  return data || [];
}
