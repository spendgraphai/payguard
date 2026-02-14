import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * GET /api/connect-stripe
 * Redirects the user to Stripe OAuth for account connection.
 */
export async function GET(req: NextRequest) {
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/connect-stripe/callback`;

  if (!clientId) {
    return NextResponse.json(
      { error: "Stripe Connect is not configured. Set STRIPE_CONNECT_CLIENT_ID." },
      { status: 500 }
    );
  }

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: "read_only",
    redirect_uri: redirectUri,
  });

  return NextResponse.redirect(
    `https://connect.stripe.com/oauth/authorize?${params.toString()}`
  );
}
