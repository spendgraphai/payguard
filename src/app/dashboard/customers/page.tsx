"use client";

import { useEffect, useState } from "react";
import { StatusBadge, Spinner } from "@/components/ui";

interface Customer {
  id: string;
  email: string;
  stripe_customer_id: string | null;
  subscription_status: string | null;
  subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
      } catch {
        console.error("Failed to fetch customers");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filtered = filter === "all"
    ? customers
    : customers.filter((c) => c.subscription_status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner className="h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
          <p className="text-muted-foreground mt-1">
            {customers.length} total customers
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["all", "active", "past_due", "canceled", "trialing"].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === status
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {status === "all" ? "All" : status.replace(/_/g, " ")}
            {status !== "all" && (
              <span className="ml-1.5 opacity-70">
                ({customers.filter((c) => c.subscription_status === status).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Stripe ID</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Period End</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  No customers found
                </td>
              </tr>
            ) : (
              filtered.map((customer) => (
                <tr key={customer.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{customer.email}</td>
                  <td className="px-4 py-3">
                    {customer.subscription_status ? (
                      <StatusBadge status={customer.subscription_status} />
                    ) : (
                      <span className="badge badge-muted">none</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {customer.stripe_customer_id || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {customer.current_period_end
                      ? formatDate(customer.current_period_end)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(customer.created_at)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
