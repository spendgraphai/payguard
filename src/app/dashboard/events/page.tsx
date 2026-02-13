"use client";

import { useEffect, useState } from "react";
import { StatusBadge, Spinner } from "@/components/ui";

interface PaymentEvent {
  id: string;
  stripe_event_id: string;
  event_type: string;
  customer_id: string | null;
  amount: number | null;
  currency: string | null;
  status: string;
  created_at: string;
}

function formatCurrency(cents: number, currency = "usd"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function eventLabel(type: string): string {
  return type.replace(/\./g, " → ").replace(/_/g, " ");
}

export default function EventsPage() {
  const [events, setEvents] = useState<PaymentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        setEvents(json.recentEvents || []);
      } catch {
        console.error("Failed to fetch events");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filtered = filter === "all"
    ? events
    : events.filter((e) => e.status === filter);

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
        <h1 className="text-3xl font-bold tracking-tight">Payment Events</h1>
        <p className="text-muted-foreground mt-1">
          Stripe webhook events log
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "succeeded", "failed", "pending"].map((status) => (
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
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Event Type</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Amount</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Stripe Event ID</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  No events found
                </td>
              </tr>
            ) : (
              filtered.map((event) => (
                <tr key={event.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium capitalize">{eventLabel(event.event_type)}</td>
                  <td className="px-4 py-3"><StatusBadge status={event.status} /></td>
                  <td className="px-4 py-3 font-mono text-sm">
                    {event.amount ? formatCurrency(event.amount, event.currency || "usd") : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground max-w-[200px] truncate">
                    {event.stripe_event_id}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(event.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
