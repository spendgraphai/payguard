import { supabaseAdmin } from "@/lib/supabase/server";
import type Stripe from "stripe";
import type { Customer } from "@/types/database";

/**
 * Find or create a customer record from a Stripe customer object.
 */
export async function upsertCustomerFromStripe(
  stripeCustomer: Stripe.Customer
): Promise<Customer> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .upsert(
      {
        email: stripeCustomer.email || "",
        stripe_customer_id: stripeCustomer.id,
      },
      { onConflict: "stripe_customer_id" }
    )
    .select()
    .single();

  if (error) throw new Error(`Failed to upsert customer: ${error.message}`);
  return data as Customer;
}

/**
 * Find a customer by their Stripe customer ID.
 */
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

/**
 * Update a customer subscription info.
 */
export async function updateSubscriptionStatus(
  customerId: string,
  status: string,
  subscriptionId: string | null,
  currentPeriodEnd: string | null
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("customers")
    .update({
      subscription_status: status as
        | "active"
        | "past_due"
        | "canceled"
        | "trialing"
        | "unpaid",
      subscription_id: subscriptionId,
      current_period_end: currentPeriodEnd,
    })
    .eq("id", customerId);

  if (error)
    throw new Error(`Failed to update subscription: ${error.message}`);
}

/**
 * Get all customers with relevant stats for the dashboard.
 */
export async function getAllCustomers(): Promise<Customer[]> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch customers: ${error.message}`);
  return (data as Customer[]) || [];
}

/**
 * Get a single customer by ID.
 */
export async function getCustomerById(id: string): Promise<Customer> {
  const { data, error } = await supabaseAdmin
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(`Failed to fetch customer: ${error.message}`);
  return data as Customer;
}
