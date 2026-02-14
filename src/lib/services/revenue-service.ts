import { supabaseAdmin } from "@/lib/supabase/server";
import type { Customer } from "@/types/database";

export interface RevenueMetrics {
  revenueAtRisk: number;
  recovered: number;
  permanentlyLost: number;
  silentExpirations: number;
  totalMRR: number;
  activeCustomers: number;
  atRiskCount: number;
  recoveredCount: number;
  lostCount: number;
}

/**
 * Compute revenue leakage metrics from real customer data.
 */
export async function getRevenueMetrics(): Promise<RevenueMetrics> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*");

  if (error) throw new Error(`Failed to fetch customers: ${error.message}`);
  const customers = (data as Customer[]) || [];

  const atRisk = customers.filter(
    (c) => c.risk_status === "at_risk" || c.risk_status === "pending"
  );
  const recovered = customers.filter((c) => c.risk_status === "recovered");
  const lost = customers.filter(
    (c) => c.risk_status === "lost" || c.risk_status === "churned"
  );
  const silentExpired = customers.filter(
    (c) =>
      c.issue_type?.includes("Trial expired") ||
      (c.subscription_status === "trialing" &&
        c.trial_ends_at &&
        new Date(c.trial_ends_at) < new Date() &&
        !c.has_payment_method)
  );

  return {
    revenueAtRisk: atRisk.reduce((s, c) => s + c.mrr_cents, 0),
    recovered: recovered.reduce((s, c) => s + c.mrr_cents, 0),
    permanentlyLost: lost.reduce((s, c) => s + c.mrr_cents, 0),
    silentExpirations: silentExpired.reduce((s, c) => s + c.mrr_cents, 0),
    totalMRR: customers.reduce((s, c) => s + c.mrr_cents, 0),
    activeCustomers: customers.filter(
      (c) => c.subscription_status === "active"
    ).length,
    atRiskCount: atRisk.length,
    recoveredCount: recovered.length,
    lostCount: lost.length,
  };
}

/**
 * Classify a customer's issue type based on their state.
 */
export function classifyIssue(customer: {
  subscription_status: string | null;
  risk_status: string;
  has_payment_method: boolean;
  trial_ends_at: string | null;
}, retryAttempts?: number): string | null {
  if (customer.subscription_status === "past_due") {
    const attempt = retryAttempts ?? 0;
    if (attempt >= 3) return "Failed renewal (3rd retry)";
    if (attempt >= 2) return "Failed renewal (2nd retry)";
    return "Failed renewal (1st retry)";
  }

  if (
    customer.subscription_status === "trialing" &&
    customer.trial_ends_at &&
    !customer.has_payment_method
  ) {
    const trialEnd = new Date(customer.trial_ends_at);
    if (trialEnd < new Date()) return "Trial expired (no card)";
    return "Trial ending soon";
  }

  if (customer.risk_status === "recovered") return "Payment recovered";
  if (customer.risk_status === "churned") return "Canceled post-failure";
  if (customer.subscription_status === "canceled") return "Subscription canceled";

  return null;
}

/**
 * Determine risk status from customer state.
 */
export function computeRiskStatus(customer: {
  subscription_status: string | null;
  has_payment_method: boolean;
  trial_ends_at: string | null;
}): "healthy" | "at_risk" | "recovered" | "lost" | "churned" | "pending" {
  if (customer.subscription_status === "past_due") return "at_risk";
  if (customer.subscription_status === "canceled") return "churned";
  if (customer.subscription_status === "unpaid") return "lost";
  if (
    customer.subscription_status === "trialing" &&
    customer.trial_ends_at &&
    !customer.has_payment_method
  ) {
    const trialEnd = new Date(customer.trial_ends_at);
    const threeDaysFromNow = new Date(Date.now() + 3 * 86400000);
    if (trialEnd < new Date()) return "lost";
    if (trialEnd < threeDaysFromNow) return "at_risk";
  }
  if (customer.subscription_status === "active") return "healthy";
  return "pending";
}
