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
  TrendingUp,
  Eye,
  Lock,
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
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition">
              Pricing
            </Link>
            <Link href="/security" className="text-sm font-medium text-muted-foreground hover:text-foreground transition">
              Security
            </Link>
            <Link href="/connect-stripe" className="text-sm font-medium text-muted-foreground hover:text-foreground transition">
              Connect Stripe
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-6">
          <Eye className="h-3.5 w-3.5" />
          Revenue visibility for Stripe subscriptions
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-tight max-w-4xl mx-auto">
          See how much subscription revenue you&apos;re{" "}
          <span className="text-primary">actually losing</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          PayGuard connects to your Stripe account and shows you the real revenue impact
          of failed payments, retries, and expired trials. No digging through dashboards.
          No spreadsheets. Just the numbers that matter.
        </p>
        <div className="mt-10 flex gap-4 justify-center flex-wrap">
          <Link
            href="/connect-stripe"
            className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition flex items-center gap-2"
          >
            Connect Stripe to run a free scan
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg bg-muted px-6 py-3 text-sm font-semibold hover:bg-muted/80 transition flex items-center gap-2"
          >
            View Sample Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Read-only access. Takes about a minute. You can disconnect anytime.
        </p>
      </section>

      {/* LeakGuard-style sample data preview */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <div className="rounded-xl border bg-card p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BarChart3 className="h-4 w-4" />
              Reports / Revenue Leakage
            </div>
            <span className="badge badge-info text-xs">Sample data</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <div>
              <p className="text-xs text-muted-foreground">Revenue at Risk</p>
              <p className="text-2xl font-bold text-destructive">$4,280</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Recovered</p>
              <p className="text-2xl font-bold text-success">$1,890</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Permanently Lost</p>
              <p className="text-2xl font-bold">$2,340</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Silent Expirations</p>
              <p className="text-2xl font-bold text-warning">$1,120</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-semibold text-muted-foreground">Customer</th>
                  <th className="text-left py-2 font-semibold text-muted-foreground">Issue</th>
                  <th className="text-right py-2 font-semibold text-muted-foreground">MRR</th>
                  <th className="text-left py-2 font-semibold text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="py-2.5 font-medium">alex@startup.io</td>
                  <td className="py-2.5 text-muted-foreground">Failed renewal (3rd retry)</td>
                  <td className="py-2.5 text-right font-mono">$149</td>
                  <td className="py-2.5"><span className="badge badge-danger">At Risk</span></td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium">team@agency.com</td>
                  <td className="py-2.5 text-muted-foreground">Trial expired (no card)</td>
                  <td className="py-2.5 text-right font-mono">$79</td>
                  <td className="py-2.5"><span className="badge badge-muted">Lost</span></td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium">ops@fintech.co</td>
                  <td className="py-2.5 text-muted-foreground">Payment recovered</td>
                  <td className="py-2.5 text-right font-mono">$299</td>
                  <td className="py-2.5"><span className="badge badge-success">Recovered</span></td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium">billing@iecomm.shop</td>
                  <td className="py-2.5 text-muted-foreground">Canceled post-failure</td>
                  <td className="py-2.5 text-right font-mono">$49</td>
                  <td className="py-2.5"><span className="badge badge-muted">Churned</span></td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium">cfo@b2b-saas.io</td>
                  <td className="py-2.5 text-muted-foreground">Failed renewal (1st retry)</td>
                  <td className="py-2.5 text-right font-mono">$149</td>
                  <td className="py-2.5"><span className="badge badge-warning">Pending</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* The Problem */}
      <section className="bg-muted/50 py-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl font-bold mb-4">The problem</h2>
          <div className="space-y-4 text-muted-foreground leading-relaxed">
            <p>Stripe gives you all the data, but it doesn&apos;t give you a clear answer.</p>
            <p>Failed payments show up in one place. Retries show up somewhere else. Trial expirations are easy to miss entirely. Unless you&apos;re actively checking every week, it&apos;s very easy for revenue to quietly slip away.</p>
            <p>Most founders only realize something is wrong after MRR drops or a customer reaches out.</p>
          </div>

          <h2 className="text-2xl font-bold mb-4 mt-12">What PayGuard does</h2>
          <div className="space-y-4 text-muted-foreground leading-relaxed">
            <p>PayGuard pulls those events together and shows what they actually mean for your revenue.</p>
            <p>Instead of lists of invoices or events, you see how much money is still at risk, how much was recovered, and how much is already gone.</p>
            <p>It&apos;s not just payment recovery software. It&apos;s visibility into what&apos;s really happening.</p>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight">
            Visibility + Recovery in one platform
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            See the problem, fix the problem. All automated.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon={<Eye className="h-6 w-6" />} title="Revenue Leakage Dashboard" desc="See Revenue at Risk, Recovered, Permanently Lost, and Silent Expirations at a glance." />
          <FeatureCard icon={<RefreshCw className="h-6 w-6" />} title="Smart Payment Retries" desc="Automatically retry failed payments with exponential backoff. 4 attempts over 16 days." />
          <FeatureCard icon={<Mail className="h-6 w-6" />} title="Dunning Email Sequences" desc="3-step escalating email sequence notifies customers with increasing urgency." />
          <FeatureCard icon={<CreditCard className="h-6 w-6" />} title="Self-Serve Card Updates" desc="Secure Stripe-powered page where customers update their payment method." />
          <FeatureCard icon={<TrendingUp className="h-6 w-6" />} title="Trial Expiration Tracking" desc="Monitor trials expiring without a payment method. Catch silent revenue leaks." />
          <FeatureCard icon={<Lock className="h-6 w-6" />} title="Read-Only Stripe Access" desc="Connect with minimal permissions. We can never charge customers or issue refunds." />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-muted/50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-center mb-16">How it works</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <Step num="01" title="Connect Stripe" desc="One-click OAuth connection with read-only access to your subscription data." />
            <Step num="02" title="Instant Scan" desc="PayGuard analyzes your invoices, subscriptions, and trials in seconds." />
            <Step num="03" title="See Leakage" desc="Dashboard shows Revenue at Risk, Recovered, Lost, and Silent Expirations." />
            <Step num="04" title="Auto Recovery" desc="Smart retries and dunning emails recover revenue automatically." />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold mb-4">Stop guessing. Start seeing.</h2>
        <p className="text-muted-foreground mb-8">
          Connect your Stripe account and get your revenue leakage report in under 60 seconds.
        </p>
        <Link
          href="/connect-stripe"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground hover:bg-primary/90 transition"
        >
          Connect Stripe to run a free scan <ArrowRight className="h-5 w-5" />
        </Link>
        <p className="mt-3 text-xs text-muted-foreground">
          PayGuard cannot charge customers, issue refunds, or change anything in your Stripe account.
        </p>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-semibold">Pay<span className="text-primary">Guard</span></span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/pricing" className="hover:text-foreground transition">Pricing</Link>
            <Link href="/security" className="hover:text-foreground transition">Security</Link>
            <Link href="/dashboard" className="hover:text-foreground transition">Dashboard</Link>
          </div>
          <p className="text-sm text-muted-foreground">&copy; 2026 PayGuard. All rights reserved.</p>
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
