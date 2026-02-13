import Link from "next/link";
import {
  Shield,
  RefreshCw,
  Mail,
  CreditCard,
  BarChart3,
  Zap,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">
              Pay<span className="text-primary">Guard</span>
            </span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
          >
            Open Dashboard
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-6">
          <Zap className="h-3.5 w-3.5" />
          Recover failed payments automatically
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-tight max-w-3xl mx-auto">
          Stop losing revenue to{" "}
          <span className="text-primary">failed payments</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          PayGuard automatically retries failed payments, sends smart dunning
          email sequences, and lets customers update their cards \u2014 recovering
          revenue you would otherwise lose to involuntary churn.
        </p>
        <div className="mt-10 flex gap-4 justify-center">
          <Link
            href="/dashboard"
            className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition flex items-center gap-2"
          >
            Go to Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Features grid */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything you need to recover failed payments
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            A complete payment recovery system built on Stripe, with smart retries,
            automated emails, and self-serve card updates.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon={<RefreshCw className="h-6 w-6" />} title="Smart Payment Retries" desc="Automatically retry failed payments with exponential backoff. 4 attempts over 7 days." />
          <FeatureCard icon={<Mail className="h-6 w-6" />} title="Dunning Email Sequences" desc="3-step escalating email sequence notifies customers with increasing urgency and clear CTAs." />
          <FeatureCard icon={<CreditCard className="h-6 w-6" />} title="Self-Serve Card Updates" desc="Secure Stripe-powered page where customers update their payment method from dunning emails." />
          <FeatureCard icon={<BarChart3 className="h-6 w-6" />} title="Recovery Dashboard" desc="Real-time visibility into recovery rates, retry queues, email delivery, and subscription health." />
          <FeatureCard icon={<Zap className="h-6 w-6" />} title="Stripe Webhooks" desc="Idempotent webhook handler processes payment events in real-time. No polling, no duplicates." />
          <FeatureCard icon={<Shield className="h-6 w-6" />} title="Built for Reliability" desc="Vercel + Supabase. Scales automatically, zero infra to manage. Full audit log of every event." />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-muted/50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-center mb-16">How it works</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <Step num="01" title="Payment Fails" desc="Stripe sends a webhook when a subscription payment is declined." />
            <Step num="02" title="Retry Scheduled" desc="PayGuard queues automatic retries with smart backoff timing." />
            <Step num="03" title="Emails Sent" desc="Customer receives an escalating email sequence with a card update link." />
            <Step num="04" title="Revenue Recovered" desc="Payment succeeds via retry or updated card. Customer stays subscribed." />
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="rounded-xl border bg-card p-10">
          <h2 className="text-2xl font-bold tracking-tight mb-6">Built with modern, reliable tech</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {["Next.js 16 \u2014 App Router with API routes", "Stripe \u2014 Payments, subscriptions, webhooks", "Supabase \u2014 PostgreSQL database with RLS", "Resend \u2014 Transactional email delivery", "Vercel \u2014 Serverless hosting with cron jobs", "TypeScript \u2014 End-to-end type safety"].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <CheckCircle className="h-5 w-5 text-success mt-0.5 shrink-0" />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-semibold">Pay<span className="text-primary">Guard</span></span>
          </div>
          <p className="text-sm text-muted-foreground">\u00a9 2026 PayGuard. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-xl border bg-card p-8 card-hover">
      <div className="rounded-lg bg-primary/10 w-12 h-12 flex items-center justify-center text-primary mb-4">{icon}</div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function Step({ num, title, desc }: { num: string; title: string; desc: string }) {
  return (
    <div className="text-center">
      <div className="text-4xl font-bold text-primary/20 mb-3">{num}</div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}
