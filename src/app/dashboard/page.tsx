"use client";

import { useEffect, useState } from "react";
import {
  DollarSign,
  Users,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Mail,
  RefreshCw,
  Activity,
  ShieldAlert,
  Eye,
} from "lucide-react";
import { StatCard, StatusBadge, RiskBadge, Spinner } from "@/components/ui";

interface DashboardData {
  demo: boolean;
  revenue: {
    revenueAtRisk: number;
    recovered: number;
    permanentlyLost: number;
    silentExpirations: number;
    totalMRR: number;
    activeCustomers: number;
    atRiskCount: number;
    recoveredCount: number;
    lostCount: number;
  };
  overview: {
    totalCustomers: number;
    activeSubscriptions: number;
    pastDue: number;
    canceled: number;
    trialing: number;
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
  customers: Array<{
    id: string;
    email: string;
    subscription_status: string | null;
    mrr_cents: number;
    risk_status: string;
    issue_type: string | null;
    created_at: string;
  }>;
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
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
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

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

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
          <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const issueCustomers = data.customers.filter((c) => c.issue_type);
  const displayedCustomers = showAll ? issueCustomers : issueCustomers.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Revenue Leakage</h1>
            {data.demo && (
              <span className="badge badge-info text-xs">Sample data</span>
            )}
          </div>
          <p className="text-muted-foreground mt-1">
            See how much subscription revenue you&apos;re actually losing
          </p>
        </div>
        {data.demo && (
          <a
            href="/connect-stripe"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition flex items-center gap-2"
          >
            Connect Stripe to run a free scan
          </a>
        )}
      </div>

      {/* Revenue leakage cards — like LeakGuard */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-6 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Revenue at Risk</p>
          <p className="text-3xl font-bold tracking-tight text-destructive">{formatCurrency(data.revenue.revenueAtRisk)}</p>
          <p className="text-xs text-muted-foreground">{data.revenue.atRiskCount} customers</p>
        </div>
        <div className="rounded-xl border bg-card p-6 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Recovered</p>
          <p className="text-3xl font-bold tracking-tight text-success">{formatCurrency(data.revenue.recovered)}</p>
          <p className="text-xs text-muted-foreground">{data.revenue.recoveredCount} customers</p>
        </div>
        <div className="rounded-xl border bg-card p-6 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Permanently Lost</p>
          <p className="text-3xl font-bold tracking-tight">{formatCurrency(data.revenue.permanentlyLost)}</p>
          <p className="text-xs text-muted-foreground">{data.revenue.lostCount} customers</p>
        </div>
        <div className="rounded-xl border bg-card p-6 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Silent Expirations</p>
          <p className="text-3xl font-bold tracking-tight text-warning">{formatCurrency(data.revenue.silentExpirations)}</p>
          <p className="text-xs text-muted-foreground">Trials lost without converting</p>
        </div>
      </div>

      {/* Subscription Issues table — like LeakGuard */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-muted-foreground" />
            Subscription Issues
          </h2>
          <span className="text-sm text-muted-foreground">
            {showAll
              ? `${issueCustomers.length} shown`
              : `${Math.min(5, issueCustomers.length)} of ${issueCustomers.length} shown`}
          </span>
        </div>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Customer</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Issue</th>
                <th className="px-4 py-3 text-right font-semibold text-muted-foreground">MRR</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {displayedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">
                    No subscription issues detected. All systems healthy!
                  </td>
                </tr>
              ) : (
                displayedCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{c.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.issue_type}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium">{formatCurrency(c.mrr_cents)}</td>
                    <td className="px-4 py-3"><RiskBadge status={c.risk_status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {issueCustomers.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-primary hover:text-primary/80 font-medium transition flex items-center gap-1"
          >
            <Eye className="h-4 w-4" />
            {showAll ? "Show less" : `Show all ${issueCustomers.length} issues`}
          </button>
        )}
      </div>

      {/* System stats */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total MRR"
          value={formatCurrency(data.revenue.totalMRR)}
          subtitle={`${data.overview.activeSubscriptions} active subscriptions`}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatCard
          title="Recovery Rate"
          value={`${data.overview.retryRecoveryRate}%`}
          subtitle="Smart retry success"
          icon={<TrendingUp className="h-5 w-5" />}
          trend={{
            value: `${data.retryStats.succeeded} of ${data.retryStats.total} retries`,
            positive: data.overview.retryRecoveryRate > 50,
          }}
        />
        <StatCard
          title="Past Due"
          value={data.overview.pastDue}
          subtitle="Active recovery"
          icon={<AlertTriangle className="h-5 w-5" />}
          className={data.overview.pastDue > 0 ? "border-warning/50" : ""}
        />
        <StatCard
          title="Emails Sent"
          value={data.emailStats.sent}
          subtitle={`${data.emailStats.pending} pending`}
          icon={<Mail className="h-5 w-5" />}
        />
      </div>

      {/* Operational panels */}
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
    </div>
  );
}
