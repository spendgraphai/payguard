import { NextRequest, NextResponse } from "next/server";
import { getAllCustomers } from "@/lib/services/customer-service";
import { getPaymentStats, getRecentPaymentEvents } from "@/lib/services/payment-event-service";
import { getEmailStats, getRecentEmails } from "@/lib/services/email-service";
import { getRetryStats, getRecentRetries } from "@/lib/services/retry-service";
import { getRevenueMetrics } from "@/lib/services/revenue-service";
import { isDemoMode, DEMO_CUSTOMERS, DEMO_EVENTS, computeDemoRevenueMetrics } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  // Demo mode: return sample data if Supabase isn't configured
  if (isDemoMode()) {
    const revenue = computeDemoRevenueMetrics(DEMO_CUSTOMERS);
    return NextResponse.json({
      demo: true,
      revenue,
      overview: {
        totalCustomers: DEMO_CUSTOMERS.length,
        activeSubscriptions: DEMO_CUSTOMERS.filter(c => c.subscription_status === "active").length,
        pastDue: DEMO_CUSTOMERS.filter(c => c.subscription_status === "past_due").length,
        canceled: DEMO_CUSTOMERS.filter(c => c.subscription_status === "canceled").length,
        trialing: DEMO_CUSTOMERS.filter(c => c.subscription_status === "trialing").length,
        paymentSuccessRate: 73,
        recoveredAmount30d: revenue.recovered,
        retryRecoveryRate: 62,
      },
      paymentStats: {
        totalEvents30d: DEMO_EVENTS.length,
        totalEvents7d: DEMO_EVENTS.filter(e => {
          const d = new Date(e.created_at);
          return d > new Date(Date.now() - 7 * 86400000);
        }).length,
        succeeded30d: DEMO_EVENTS.filter(e => e.status === "succeeded").length,
        failed30d: DEMO_EVENTS.filter(e => e.status === "failed").length,
        recoveredAmount30d: revenue.recovered,
        successRate: 73,
      },
      emailStats: { total: 18, pending: 3, sent: 12, failed: 3, sentThisWeek: 5 },
      retryStats: { total: 8, pending: 3, succeeded: 3, exhausted: 2, recoveryRate: 62 },
      recentEvents: DEMO_EVENTS,
      recentEmails: [],
      recentRetries: [],
      customers: DEMO_CUSTOMERS,
    });
  }

  try {
    const [customers, paymentStats, emailStats, retryStats, revenue, recentEvents, recentEmails, recentRetries] =
      await Promise.all([
        getAllCustomers(),
        getPaymentStats(),
        getEmailStats(),
        getRetryStats(),
        getRevenueMetrics(),
        getRecentPaymentEvents(30),
        getRecentEmails(30),
        getRecentRetries(30),
      ]);

    const activeSubscriptions = customers.filter(
      (c) => c.subscription_status === "active" || c.subscription_status === "trialing"
    ).length;

    return NextResponse.json({
      demo: false,
      revenue,
      overview: {
        totalCustomers: customers.length,
        activeSubscriptions,
        pastDue: customers.filter((c) => c.subscription_status === "past_due").length,
        canceled: customers.filter((c) => c.subscription_status === "canceled").length,
        trialing: customers.filter((c) => c.subscription_status === "trialing").length,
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
