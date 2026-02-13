import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getCustomerById } from "@/lib/services/customer-service";

export const runtime = "nodejs";

/**
 * POST /api/update-payment-method
 * Sets a new payment method as default for the customer.
 */
export async function POST(req: NextRequest) {
  try {
    const { customerId, paymentMethodId } = await req.json();

    if (!customerId || !paymentMethodId) {
      return NextResponse.json(
        { error: "Missing customerId or paymentMethodId" },
        { status: 400 }
      );
    }

    const customer = await getCustomerById(customerId);

    if (!customer?.stripe_customer_id) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Attach payment method to customer (if not already)
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customer.stripe_customer_id,
    });

    // Set as default payment method
    await stripe.customers.update(customer.stripe_customer_id, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to update payment method:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
