import { NextRequest, NextResponse } from "next/server";
import { constructWebhookEvent, stripe } from "@/lib/stripe";
import {
  upsertCustomerFromStripe,
  findCustomerByStripeId,
  updateSubscriptionStatus,
  updateCustomerRisk,
  updateCustomerMRR,
} from "@/lib/services/customer-service";
import {
  eventAlreadyProcessed,
  logPaymentEvent,
} from "@/lib/services/payment-event-service";
import {
  queuePaymentFailureSequence,
  queueRecoveryEmail,
  cancelPendingFailureEmails,
} from "@/lib/services/email-service";
import { scheduleRetry, cancelRetries } from "@/lib/services/retry-service";
import type Stripe from "stripe";

export const runtime = "nodejs";

function getSubscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  const sub = invoice.parent?.subscription_details?.subscription;
  if (!sub) return null;
  return typeof sub === "string" ? sub : sub.id;
}

function getCustomerIdString(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null
): string | null {
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}

export async function POST(req: NextRequest) {
  let event: Stripe.Event;

  try {
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
    }
    event = constructWebhookEvent(body, signature);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (await eventAlreadyProcessed(event.id)) {
    return NextResponse.json({ received: true, skipped: true });
  }

  try {
    switch (event.type) {
      case "invoice.payment_succeeded":
        await handlePaymentSucceeded(event);
        break;
      case "invoice.payment_failed":
        await handlePaymentFailed(event);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event);
        break;
      case "customer.subscription.trial_will_end":
        await handleTrialWillEnd(event);
        break;
      case "customer.created":
      case "customer.updated":
        await handleCustomerUpsert(event);
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`Error processing ${event.type}:`, message);
    return NextResponse.json({ received: true, error: message }, { status: 200 });
  }

  return NextResponse.json({ received: true });
}

async function handlePaymentSucceeded(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const stripeCustomerId = getCustomerIdString(invoice.customer);
  if (!stripeCustomerId) return;

  const customer = await findCustomerByStripeId(stripeCustomerId);

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: customer?.id || null,
    amount: invoice.amount_paid,
    currency: invoice.currency,
    status: "succeeded",
    metadata: { invoice_id: invoice.id },
  });

  if (customer) {
    await cancelPendingFailureEmails(customer.id);
    await cancelRetries(invoice.id);

    await queueRecoveryEmail({
      customerId: customer.id,
      email: customer.email,
      amount: String(invoice.amount_paid),
      currency: invoice.currency,
    });

    const subscriptionId = getSubscriptionIdFromInvoice(invoice);
    await updateSubscriptionStatus(customer.id, "active", subscriptionId, null);
    await updateCustomerRisk(customer.id, "recovered", "Payment recovered");
  }
}

async function handlePaymentFailed(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const stripeCustomerId = getCustomerIdString(invoice.customer);
  if (!stripeCustomerId) return;

  const stripeCustomer = await stripe.customers.retrieve(stripeCustomerId);
  if (stripeCustomer.deleted) return;

  // Fetch subscription for MRR
  const subscriptionId = getSubscriptionIdFromInvoice(invoice);
  let subscription: Stripe.Subscription | null = null;
  if (subscriptionId) {
    try {
      subscription = await stripe.subscriptions.retrieve(subscriptionId);
    } catch { /* ignore */ }
  }

  const customer = await upsertCustomerFromStripe(
    stripeCustomer as Stripe.Customer,
    subscription
  );

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: customer.id,
    amount: invoice.amount_due,
    currency: invoice.currency,
    status: "failed",
    metadata: { invoice_id: invoice.id, attempt: invoice.attempt_count },
  });

  await updateSubscriptionStatus(customer.id, "past_due", subscriptionId, null);

  await scheduleRetry({
    customerId: customer.id,
    stripeInvoiceId: invoice.id,
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  await queuePaymentFailureSequence({
    customerId: customer.id,
    email: customer.email,
    amount: String(invoice.amount_due),
    currency: invoice.currency,
    updateCardUrl: `${appUrl}/update-card/${customer.id}`,
  });
}

async function handleSubscriptionUpdated(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const stripeCustomerId = getCustomerIdString(subscription.customer);
  if (!stripeCustomerId) return;

  const customer = await findCustomerByStripeId(stripeCustomerId);
  if (!customer) return;

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: customer.id,
    amount: null,
    currency: null,
    status: "pending",
    metadata: { subscription_status: subscription.status },
  });

  // Sync MRR
  if (subscription.items?.data?.[0]?.price?.unit_amount) {
    let mrr = subscription.items.data[0].price.unit_amount;
    const interval = subscription.items.data[0].price.recurring?.interval;
    if (interval === "year") mrr = Math.round(mrr / 12);
    await updateCustomerMRR(customer.id, mrr);
  }

  await updateSubscriptionStatus(customer.id, subscription.status, subscription.id, null);
}

async function handleSubscriptionDeleted(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const stripeCustomerId = getCustomerIdString(subscription.customer);
  if (!stripeCustomerId) return;

  const customer = await findCustomerByStripeId(stripeCustomerId);
  if (!customer) return;

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: customer.id,
    amount: null,
    currency: null,
    status: "failed",
    metadata: { cancellation_reason: "subscription_deleted" },
  });

  await updateSubscriptionStatus(customer.id, "canceled", null, null);
  await cancelPendingFailureEmails(customer.id);
}

async function handleTrialWillEnd(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const stripeCustomerId = getCustomerIdString(subscription.customer);
  if (!stripeCustomerId) return;

  const customer = await findCustomerByStripeId(stripeCustomerId);
  if (!customer) return;

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: customer.id,
    amount: null,
    currency: null,
    status: "pending",
    metadata: { trial_end: subscription.trial_end },
  });

  // Check if customer has a payment method
  const stripeCustomer = await stripe.customers.retrieve(stripeCustomerId);
  if (stripeCustomer.deleted) return;

  const hasPaymentMethod = !!(stripeCustomer as Stripe.Customer).invoice_settings?.default_payment_method;

  if (!hasPaymentMethod) {
    await updateCustomerRisk(customer.id, "at_risk", "Trial ending soon");
  }
}

async function handleCustomerUpsert(event: Stripe.Event) {
  const stripeCustomer = event.data.object as Stripe.Customer;

  await logPaymentEvent({
    stripeEventId: event.id,
    eventType: event.type,
    customerId: null,
    amount: null,
    currency: null,
    status: "pending",
    metadata: { stripe_customer_id: stripeCustomer.id },
  });

  // Fetch active subscription for MRR
  let subscription: Stripe.Subscription | null = null;
  try {
    const subs = await stripe.subscriptions.list({
      customer: stripeCustomer.id,
      status: "all",
      limit: 1,
    });
    subscription = subs.data[0] || null;
  } catch { /* ignore */ }

  await upsertCustomerFromStripe(stripeCustomer, subscription);
}
