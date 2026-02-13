import { NextRequest, NextResponse } from "next/server";
import { getAllCustomers } from "@/lib/services/customer-service";
import {
  getPaymentStats,
  getRecentPaymentEvents,
} from "@/lib/services/payment-event-service";
import { getEmailStats, getRecentEmails } from "@/lib/services/email-service";
import {
  getRetryStats,
  getRecentRetries,
} from "@/lib/services/retry-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/dashboard
 * Returns all dashboard data in a single call.
 */
export async function GET(_req: NextRequest) {
  try {
    const [
      customers,
      paymentStats,
      emailStats,
      retryStats,
      recentEvents,
      recentEmails,
      recentRetries,
    ] = await Promise.all([
      getAllCustomers(),
      getPaymentStats(),
      getEmailStats(),
      getRetryStats(),
      getRecentPaymentEvents(30),
      getRecentEmails(30),
      getRecentRetries(30),
    ]);

    // Compute aggregate metrics
    const activeSubscriptions = customers.filter(
      (c) =>
        c.subscription_status === "active" ||
        c.subscription_status === "trialing"
    ).length;

    const pastDue = customers.filter(
      (c) => c.subscription_status === "past_due"
    ).length;

    const canceled = customers.filter(
      (c) => c.subscription_status === "canceled"
    ).length;

    return NextResponse.json({
      overview: {
        totalCustomers: customers.length,
        activeSubscriptions,
        pastDue,
        canceled,
        paymentSuccessRate: paymentStats.successRate,
        recoveredAmount30d: paymentStats.recoveredAmount30d,
        retryRecoveryRate: retryStats.recoveryRate,
      },
      paymentStats,
      emailStats,
      retryStats,
      recentEvents,
      recentEmails,
      recentRetries,
      customers,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Dashboard API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
