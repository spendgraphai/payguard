"use client";

import { useEffect, useState } from "react";
import {
  DollarSign,
  Users,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Mail,
  RefreshCw,
  Activity,
} from "lucide-react";
import { StatCard, StatusBadge, Spinner } from "@/components/ui";

interface DashboardData {
  overview: {
    totalCustomers: number;
    activeSubscriptions: number;
    pastDue: number;
    canceled: number;
    paymentSuccessRate: number;
    recoveredAmount30d: number;
    retryRecoveryRate: number;
  };
  paymentStats: {
    totalEvents30d: number;
    totalEvents7d: number;
    succeeded30d: number;
    failed30d: number;
    recoveredAmount30d: number;
    successRate: number;
  };
  emailStats: {
    total: number;
    pending: number;
    sent: number;
    failed: number;
    sentThisWeek: number;
  };
  retryStats: {
    total: number;
    pending: number;
    succeeded: number;
    exhausted: number;
    recoveryRate: number;
  };
  recentEvents: Array<{
    id: string;
    event_type: string;
    status: string;
    amount: number | null;
    currency: string | null;
    created_at: string;
  }>;
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "usd",
  }).format(cents / 100);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function eventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    "invoice.payment_succeeded": "Payment Succeeded",
    "invoice.payment_failed": "Payment Failed",
    "customer.subscription.updated": "Subscription Updated",
    "customer.subscription.deleted": "Subscription Deleted",
    "customer.created": "Customer Created",
    "customer.updated": "Customer Updated",
  };
  return map[type] || type;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) throw new Error("Failed to load dashboard data");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <Spinner className="h-8 w-8 text-primary mx-auto" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-warning mx-auto" />
          <p className="text-lg font-semibold">Failed to load dashboard</p>
          <p className="text-muted-foreground">{error || "No data available"}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Payment recovery overview and system health
        </p>
      </div>

      {/* Top-level stats */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Subscriptions"
          value={data.overview.activeSubscriptions}
          subtitle={`${data.overview.totalCustomers} total customers`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Recovered (30d)"
          value={formatCurrency(data.overview.recoveredAmount30d)}
          subtitle="Successfully retried"
          icon={<DollarSign className="h-5 w-5" />}
          trend={{
            value: `${data.overview.retryRecoveryRate}% recovery rate`,
            positive: data.overview.retryRecoveryRate > 50,
          }}
        />
        <StatCard
          title="Past Due"
          value={data.overview.pastDue}
          subtitle="Payments in retry"
          icon={<AlertTriangle className="h-5 w-5" />}
          className={data.overview.pastDue > 0 ? "border-warning/50" : ""}
        />
        <StatCard
          title="Success Rate"
          value={`${data.overview.paymentSuccessRate}%`}
          subtitle="Last 30 days"
          icon={<CheckCircle className="h-5 w-5" />}
          trend={{
            value: `${data.paymentStats.succeeded30d} of ${data.paymentStats.totalEvents30d} events`,
            positive: data.overview.paymentSuccessRate >= 90,
          }}
        />
      </div>

      {/* Secondary stats row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Payment Retries</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-success">{data.retryStats.succeeded}</p>
              <p className="text-xs text-muted-foreground">Recovered</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-warning">{data.retryStats.pending}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-destructive">{data.retryStats.exhausted}</p>
              <p className="text-xs text-muted-foreground">Exhausted</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{data.retryStats.total}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Email Queue</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-success">{data.emailStats.sent}</p>
              <p className="text-xs text-muted-foreground">Sent</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-warning">{data.emailStats.pending}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-destructive">{data.emailStats.failed}</p>
              <p className="text-xs text-muted-foreground">Failed</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{data.emailStats.sentThisWeek}</p>
              <p className="text-xs text-muted-foreground">This Week</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Event Volume</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold">{data.paymentStats.totalEvents7d}</p>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{data.paymentStats.totalEvents30d}</p>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-success">{data.paymentStats.succeeded30d}</p>
              <p className="text-xs text-muted-foreground">Succeeded</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-destructive">{data.paymentStats.failed30d}</p>
              <p className="text-xs text-muted-foreground">Failed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent events table */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Recent Events</h2>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Event</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Amount</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.recentEvents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">
                    No events yet. Connect Stripe to start receiving webhooks.
                  </td>
                </tr>
              ) : (
                data.recentEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{eventTypeLabel(event.event_type)}</td>
                    <td className="px-4 py-3"><StatusBadge status={event.status} /></td>
                    <td className="px-4 py-3 font-mono text-sm">
                      {event.amount ? formatCurrency(event.amount) : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(event.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
