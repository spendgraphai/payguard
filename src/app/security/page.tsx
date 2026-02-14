import Link from "next/link";
import { Shield, Lock, Eye, Server, Key, CheckCircle, Database } from "lucide-react";

const securityItems = [
  {
    icon: Lock,
    title: "Encrypted in Transit & at Rest",
    desc: "All data is encrypted using TLS 1.3 in transit and AES-256 at rest. Your payment data never touches our servers unencrypted.",
  },
  {
    icon: Eye,
    title: "Read-Only Stripe Access",
    desc: "PayGuard connects to Stripe with minimal permissions. We cannot charge customers, issue refunds, or modify your Stripe account.",
  },
  {
    icon: Key,
    title: "No Card Numbers Stored",
    desc: "Payment card data is handled entirely by Stripe. We never see, store, or process raw card numbers — only tokenized references.",
  },
  {
    icon: Server,
    title: "SOC 2 Infrastructure",
    desc: "Hosted on Vercel and Supabase, both SOC 2 Type II compliant. Enterprise-grade infrastructure with 99.99% uptime SLA.",
  },
  {
    icon: Database,
    title: "Row-Level Security",
    desc: "Database access is enforced at the row level using Supabase RLS policies. Service-role keys never leave the server.",
  },
  {
    icon: Shield,
    title: "Webhook Signature Verification",
    desc: "Every Stripe webhook is cryptographically verified using HMAC signatures. Unverified events are rejected immediately.",
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen">
      <nav className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">Pay<span className="text-primary">Guard</span></span>
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition">Pricing</Link>
            <Link href="/security" className="text-sm font-medium text-foreground">Security</Link>
            <Link href="/dashboard" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition">Dashboard</Link>
          </div>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full bg-success/10 px-4 py-1.5 text-sm font-medium text-success mb-6">
            <Lock className="h-3.5 w-3.5" />
            Enterprise-grade security
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Your payment data is safe with us</h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto">
            PayGuard is built with security-first principles. We follow industry best practices to protect your data at every layer.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          {securityItems.map((item) => (
            <div key={item.title} className="rounded-xl border bg-card p-8">
              <div className="rounded-lg bg-primary/10 w-12 h-12 flex items-center justify-center text-primary mb-4">
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-xl border bg-card p-10 text-center">
          <h2 className="text-2xl font-bold mb-4">Compliance & Certifications</h2>
          <div className="flex justify-center gap-8 flex-wrap">
            {["SOC 2 Type II", "GDPR Compliant", "PCI DSS (via Stripe)", "TLS 1.3", "AES-256"].map((cert) => (
              <div key={cert} className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-success" />
                <span className="text-sm font-medium">{cert}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            Have security questions? Contact our security team at{" "}
            <a href="mailto:security@payguard.app" className="text-primary hover:underline">security@payguard.app</a>
          </p>
        </div>
      </section>
    </div>
  );
}
