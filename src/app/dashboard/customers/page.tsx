"use client";

import { useEffect, useState } from "react";
import { RiskBadge, StatusBadge, Spinner } from "@/components/ui";

interface Customer {
  id: string;
  email: string;
  stripe_customer_id: string | null;
  subscription_status: string | null;
  mrr_cents: number;
  risk_status: string;
  issue_type: string | null;
  created_at: string;
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(cents / 100);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        setCustomers(json.customers || []);
      } catch { console.error("Failed to fetch customers"); }
      finally { setLoading(false); }
    }
    fetchData();
  }, []);

  const filtered = filter === "all"
    ? customers
    : filter === "issues"
    ? customers.filter((c) => c.issue_type)
    : customers.filter((c) => c.risk_status === filter);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Spinner className="h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        <p className="text-muted-foreground mt-1">{customers.length} total customers</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "issues", "healthy", "at_risk", "recovered", "churned", "lost"].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === status ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {status === "all" ? "All" : status === "issues" ? "With Issues" : status.replace(/_/g, " ")}
            <span className="ml-1.5 opacity-70">
              ({status === "all" ? customers.length
                : status === "issues" ? customers.filter(c => c.issue_type).length
                : customers.filter(c => c.risk_status === status).length})
            </span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Customer</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Issue</th>
              <th className="px-4 py-3 text-right font-semibold text-muted-foreground">MRR</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Risk</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Subscription</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No customers found</td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{c.email}</td>
                  <td className="px-4 py-3 text-muted-foreground text-sm">{c.issue_type || "—"}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium">{c.mrr_cents > 0 ? formatCurrency(c.mrr_cents) : "—"}</td>
                  <td className="px-4 py-3"><RiskBadge status={c.risk_status} /></td>
                  <td className="px-4 py-3">
                    {c.subscription_status ? <StatusBadge status={c.subscription_status} /> : <span className="badge badge-muted">none</span>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(c.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
