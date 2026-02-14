import { supabaseAdmin } from "@/lib/supabase/server";
import type Stripe from "stripe";
import type { Customer } from "@/types/database";
import { classifyIssue, computeRiskStatus } from "./revenue-service";

/**
 * Upsert customer from Stripe — now syncs MRR, risk status, issue type, trial info.
 */
export async function upsertCustomerFromStripe(
  stripeCustomer: Stripe.Customer,
  subscription?: Stripe.Subscription | null
): Promise<Customer> {
  let mrrCents = 0;
  let trialEndsAt: string | null = null;
  let hasPaymentMethod = false;

  // Check for default payment method
  if (stripeCustomer.invoice_settings?.default_payment_method) {
    hasPaymentMethod = true;
  }

  // Extract MRR and trial info from subscription
  if (subscription) {
    if (subscription.items?.data?.[0]?.price?.unit_amount) {
      mrrCents = subscription.items.data[0].price.unit_amount;
      // Adjust for interval
      const interval = subscription.items.data[0].price.recurring?.interval;
      if (interval === "year") mrrCents = Math.round(mrrCents / 12);
    }
    if (subscription.trial_end) {
      trialEndsAt = new Date(subscription.trial_end * 1000).toISOString();
    }
  }

  const subscriptionStatus = subscription?.status || null;
  const riskStatus = computeRiskStatus({
    subscription_status: subscriptionStatus,
    has_payment_method: hasPaymentMethod,
    trial_ends_at: trialEndsAt,
  });
  const issueType = classifyIssue({
    subscription_status: subscriptionStatus,
    risk_status: riskStatus,
    has_payment_method: hasPaymentMethod,
    trial_ends_at: trialEndsAt,
  });

  const { data, error } = await supabaseAdmin
    .from("customers")
    .upsert(
      {
        email: stripeCustomer.email || "",
        stripe_customer_id: stripeCustomer.id,
        mrr_cents: mrrCents,
        risk_status: riskStatus,
        issue_type: issueType,
        trial_ends_at: trialEndsAt,
        has_payment_method: hasPaymentMethod,
        subscription_status: subscriptionStatus as Customer["subscription_status"],
        subscription_id: subscription?.id || null,
      },
      { onConflict: "stripe_customer_id" }
    )
    .select()
    .single();

  if (error) throw new Error(`Failed to upsert customer: ${error.message}`);
  return data as Customer;
}

export async function findCustomerByStripeId(
  stripeCustomerId: string
): Promise<Customer | null> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*")
    .eq("stripe_customer_id", stripeCustomerId)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to find customer: ${error.message}`);
  }
  return (data as Customer) || null;
}

export async function updateSubscriptionStatus(
  customerId: string,
  status: string,
  subscriptionId: string | null,
  currentPeriodEnd: string | null
): Promise<void> {
  // Compute derived fields
  const existing = await getCustomerById(customerId);
  const riskStatus = computeRiskStatus({
    subscription_status: status,
    has_payment_method: existing.has_payment_method,
    trial_ends_at: existing.trial_ends_at,
  });
  const issueType = classifyIssue({
    subscription_status: status,
    risk_status: riskStatus,
    has_payment_method: existing.has_payment_method,
    trial_ends_at: existing.trial_ends_at,
  });

  const { error } = await supabaseAdmin
    .from("customers")
    .update({
      subscription_status: status as Customer["subscription_status"],
      subscription_id: subscriptionId,
      current_period_end: currentPeriodEnd,
      risk_status: riskStatus,
      issue_type: issueType,
    })
    .eq("id", customerId);

  if (error) throw new Error(`Failed to update subscription: ${error.message}`);
}

export async function updateCustomerRisk(
  customerId: string,
  riskStatus: Customer["risk_status"],
  issueType: string | null
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("customers")
    .update({ risk_status: riskStatus, issue_type: issueType })
    .eq("id", customerId);

  if (error) throw new Error(`Failed to update risk: ${error.message}`);
}

export async function updateCustomerMRR(
  customerId: string,
  mrrCents: number
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("customers")
    .update({ mrr_cents: mrrCents })
    .eq("id", customerId);

  if (error) throw new Error(`Failed to update MRR: ${error.message}`);
}

export async function getAllCustomers(): Promise<Customer[]> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch customers: ${error.message}`);
  return (data as Customer[]) || [];
}

export async function getCustomerById(id: string): Promise<Customer> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(`Failed to fetch customer: ${error.message}`);
  return data as Customer;
}
