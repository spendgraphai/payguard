import { NextRequest, NextResponse } from "next/server";
import { constructWebhookEvent, stripe } from "@/lib/stripe";
import {
  upsertCustomerFromStripe,
  findCustomerByStripeId,
  updateSubscriptionStatus,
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

// Disable body parsing — Stripe needs the raw body for signature verification
export const runtime = "nodejs";

/** Helper to extract subscription ID from an invoice (Stripe v20+). */
function getSubscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  const sub = invoice.parent?.subscription_details?.subscription;
  if (!sub) return null;
  return typeof sub === "string" ? sub : sub.id;
}

/** Helper to extract customer ID string from a Stripe resource. */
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
      return NextResponse.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      );
    }

    event = constructWebhookEvent(body, signature);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Idempotency: skip if we've already processed this event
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
    return NextResponse.json(
      { received: true, error: message },
      { status: 200 }
    );
  }

  return NextResponse.json({ received: true });
}

// --- Event Handlers ---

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
    // Payment recovered — cancel pending failure emails and retries
    await cancelPendingFailureEmails(customer.id);
    await cancelRetries(invoice.id);

    // Send recovery confirmation email
    await queueRecoveryEmail({
      customerId: customer.id,
      email: customer.email,
      amount: String(invoice.amount_paid),
      currency: invoice.currency,
    });

    // Ensure subscription status is current
    const subscriptionId = getSubscriptionIdFromInvoice(invoice);
    await updateSubscriptionStatus(
      customer.id,
      "active",
      subscriptionId,
      null
    );
  }
}

async function handlePaymentFailed(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const stripeCustomerId = getCustomerIdString(invoice.customer);
  if (!stripeCustomerId) return;

  // Ensure we have the customer in our DB
  const stripeCustomer = await stripe.customers.retrieve(stripeCustomerId);
  if (stripeCustomer.deleted) return;

  const customer = await upsertCustomerFromStripe(
    stripeCustomer as Stripe.Customer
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

  // Update status to past_due
  const subscriptionId = getSubscriptionIdFromInvoice(invoice);
  await updateSubscriptionStatus(
    customer.id,
    "past_due",
    subscriptionId,
    null
  );

  // Schedule automatic payment retry
  await scheduleRetry({
    customerId: customer.id,
    stripeInvoiceId: invoice.id,
  });

  // Queue the full failure email sequence
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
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

  await updateSubscriptionStatus(
    customer.id,
    subscription.status,
    subscription.id,
    null
  );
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

  // Cancel any pending retries/emails
  await cancelPendingFailureEmails(customer.id);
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

  await upsertCustomerFromStripe(stripeCustomer);
}
