import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Check if we've already processed this Stripe event (idempotency).
 */
export async function eventAlreadyProcessed(stripeEventId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("payment_events")
    .select("id")
    .eq("stripe_event_id", stripeEventId)
    .single();

  return !!data;
}

/**
 * Log a payment event from Stripe.
 */
export async function logPaymentEvent(params: {
  stripeEventId: string;
  eventType: string;
  customerId: string | null;
  amount: number | null;
  currency: string | null;
  status: "succeeded" | "failed" | "pending";
  metadata?: Record<string, unknown>;
}) {
  const { error } = await supabaseAdmin.from("payment_events").insert({
    stripe_event_id: params.stripeEventId,
    event_type: params.eventType,
    customer_id: params.customerId,
    amount: params.amount,
    currency: params.currency,
    status: params.status,
    metadata: params.metadata ?? null,
  });

  if (error) throw new Error(`Failed to log payment event: ${error.message}`);
}

/**
 * Get recent payment events for the dashboard.
 */
export async function getRecentPaymentEvents(limit = 50) {
  const { data, error } = await supabaseAdmin
    .from("payment_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch events: ${error.message}`);
  return data;
}

/**
 * Get dashboard aggregate stats.
 */
export async function getPaymentStats() {
  const { data: events, error } = await supabaseAdmin
    .from("payment_events")
    .select("event_type, status, amount, created_at");

  if (error) throw new Error(`Failed to fetch stats: ${error.message}`);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const recentEvents = events?.filter(
    (e) => new Date(e.created_at) >= thirtyDaysAgo
  ) || [];

  const weekEvents = events?.filter(
    (e) => new Date(e.created_at) >= sevenDaysAgo
  ) || [];

  const succeeded = recentEvents.filter((e) => e.status === "succeeded");
  const failed = recentEvents.filter((e) => e.status === "failed");

  const totalRecovered = succeeded
    .filter((e) => e.event_type === "invoice.payment_succeeded")
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  return {
    totalEvents30d: recentEvents.length,
    totalEvents7d: weekEvents.length,
    succeeded30d: succeeded.length,
    failed30d: failed.length,
    recoveredAmount30d: totalRecovered,
    successRate: recentEvents.length > 0
      ? Math.round((succeeded.length / recentEvents.length) * 100)
      : 0,
  };
}
