import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

/**
 * GET /api/connect-stripe/callback
 * Handles the Stripe OAuth callback — exchanges code for credentials.
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  if (error) {
    console.error("Stripe Connect error:", error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/connect-stripe?error=${error}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/connect-stripe?error=missing_code`
    );
  }

  try {
    const response = await stripe.oauth.token({
      grant_type: "authorization_code",
      code,
    });

    // Store the connected account ID (in production, save to DB)
    console.log("Stripe account connected:", response.stripe_user_id);

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard?connected=true`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Failed to connect Stripe:", message);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/connect-stripe?error=oauth_failed`
    );
  }
}
