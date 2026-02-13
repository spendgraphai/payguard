"use client";

import { useEffect, useState } from "react";
import { StatusBadge, Spinner } from "@/components/ui";

interface Retry {
  id: string;
  customer_id: string;
  stripe_invoice_id: string;
  status: string;
  attempts: number;
  max_attempts: number;
  next_retry_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RetriesPage() {
  const [retries, setRetries] = useState<Retry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        setRetries(json.recentRetries || []);
      } catch {
        console.error("Failed to fetch retries");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filtered = filter === "all"
    ? retries
    : retries.filter((r) => r.status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner className="h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payment Retries</h1>
        <p className="text-muted-foreground mt-1">
          Automatic payment retry queue and history
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "pending", "retrying", "succeeded", "exhausted"].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === status
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {status === "all" ? "All" : status}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Invoice</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Attempts</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Next Retry</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Last Error</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  No retries found
                </td>
              </tr>
            ) : (
              filtered.map((retry) => (
                <tr key={retry.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs">{retry.stripe_invoice_id}</td>
                  <td className="px-4 py-3"><StatusBadge status={retry.status} /></td>
                  <td className="px-4 py-3">
                    <span className="font-mono">{retry.attempts}/{retry.max_attempts}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {retry.next_retry_at ? formatDate(retry.next_retry_at) : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground max-w-[250px] truncate text-xs">
                    {retry.last_error || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(retry.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
