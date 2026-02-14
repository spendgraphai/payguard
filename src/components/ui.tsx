import { clsx } from "clsx";
import type { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: { value: string; positive: boolean };
  className?: string;
}

export function StatCard({ title, value, subtitle, icon, trend, className }: StatCardProps) {
  return (
    <div className={clsx("bg-card rounded-xl border p-6 card-hover", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight text-card-foreground">{value}</p>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          {trend && (
            <p className={clsx("text-sm font-medium", trend.positive ? "text-success" : "text-destructive")}>
              {trend.positive ? "\u2191" : "\u2193"} {trend.value}
            </p>
          )}
        </div>
        <div className="rounded-lg bg-primary/10 p-3 text-primary">{icon}</div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    active: "badge-success",
    trialing: "badge-info",
    succeeded: "badge-success",
    sent: "badge-success",
    past_due: "badge-warning",
    pending: "badge-warning",
    retrying: "badge-warning",
    failed: "badge-danger",
    canceled: "badge-danger",
    exhausted: "badge-danger",
    unpaid: "badge-danger",
  };
  return <span className={clsx("badge", variants[status] || "badge-muted")}>{status.replace(/_/g, " ")}</span>;
}

export function RiskBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    healthy: "badge-success",
    recovered: "badge-success",
    at_risk: "badge-danger",
    pending: "badge-warning",
    lost: "badge-muted",
    churned: "badge-muted",
  };
  const labels: Record<string, string> = {
    healthy: "Healthy",
    recovered: "Recovered",
    at_risk: "At Risk",
    pending: "Pending",
    lost: "Lost",
    churned: "Churned",
  };
  return <span className={clsx("badge", variants[status] || "badge-muted")}>{labels[status] || status}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={clsx("animate-spin h-5 w-5", className)} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export function DataTable({ headers, children, emptyMessage = "No data yet", isEmpty }: {
  headers: string[];
  children: ReactNode;
  emptyMessage?: string;
  isEmpty?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50">
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 text-left font-semibold text-muted-foreground">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{isEmpty ? (<tr><td colSpan={headers.length} className="px-4 py-12 text-center text-muted-foreground">{emptyMessage}</td></tr>) : children}</tbody>
      </table>
    </div>
  );
}
