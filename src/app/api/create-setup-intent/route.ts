import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getCustomerById } from "@/lib/services/customer-service";

export const runtime = "nodejs";

/**
 * POST /api/create-setup-intent
 * Creates a Stripe SetupIntent for securely collecting card details.
 */
export async function POST(req: NextRequest) {
  try {
    const { customerId } = await req.json();

    if (!customerId) {
      return NextResponse.json(
        { error: "Missing customerId" },
        { status: 400 }
      );
    }

    // Look up customer
    const customer = await getCustomerById(customerId);

    if (!customer?.stripe_customer_id) {
      return NextResponse.json(
        { error: "Customer not found or not linked to Stripe" },
        { status: 404 }
      );
    }

    // Create a SetupIntent
    const setupIntent = await stripe.setupIntents.create({
      customer: customer.stripe_customer_id,
      payment_method_types: ["card"],
    });

    return NextResponse.json({
      clientSecret: setupIntent.client_secret,
      customerId: customer.id,
      stripeCustomerId: customer.stripe_customer_id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to create setup intent:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
