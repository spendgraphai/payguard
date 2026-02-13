"use client";

import { useEffect, useState } from "react";
import { StatusBadge, Spinner } from "@/components/ui";

interface Email {
  id: string;
  customer_id: string;
  email_type: string;
  to_email: string;
  subject: string;
  status: string;
  scheduled_for: string;
  sent_at: string | null;
  attempts: number;
  max_attempts: number;
  created_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function emailTypeLabel(type: string): string {
  const map: Record<string, string> = {
    payment_failed_1: "Payment Failed (1st)",
    payment_failed_2: "Payment Failed (2nd)",
    payment_failed_3: "Payment Failed (Final)",
    payment_recovered: "Payment Recovered",
    card_expiring: "Card Expiring",
    subscription_canceled: "Sub. Canceled",
  };
  return map[type] || type.replace(/_/g, " ");
}

export default function EmailsPage() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        setEmails(json.recentEmails || []);
      } catch {
        console.error("Failed to fetch emails");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filtered = filter === "all"
    ? emails
    : emails.filter((e) => e.status === filter);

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
        <h1 className="text-3xl font-bold tracking-tight">Email Queue</h1>
        <p className="text-muted-foreground mt-1">
          Dunning email sequences and delivery status
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "pending", "sent", "failed"].map((status) => (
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
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Type</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">To</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Subject</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Scheduled</th>
              <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Sent</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  No emails found
                </td>
              </tr>
            ) : (
              filtered.map((email) => (
                <tr key={email.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="badge badge-info">{emailTypeLabel(email.email_type)}</span>
                  </td>
                  <td className="px-4 py-3 font-medium">{email.to_email}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-[250px] truncate">
                    {email.subject}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={email.status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(email.scheduled_for)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {email.sent_at ? formatDate(email.sent_at) : "—"}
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
