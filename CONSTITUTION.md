# PayGuard — Project Constitution

> **Living document.** Updated every time the codebase changes.
> Last updated: **2026-02-13** · Version **0.2.0**

---

## 1. Mission

PayGuard is a **revenue visibility & payment recovery SaaS** for Stripe-powered subscription businesses. It shows founders exactly how much revenue they're losing to failed payments, expired trials, and silent churn — then recovers it automatically with smart retries and dunning email sequences.

**Tagline:** *See how much subscription revenue you're actually losing.*

---

## 2. Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.1.6 |
| Language | TypeScript | 5.x |
| Runtime | React | 19.2.3 |
| Payments | Stripe SDK | 20.3.1 (API `2026-01-28.clover`) |
| Stripe Client | @stripe/react-stripe-js + @stripe/stripe-js | latest |
| Database | Supabase (PostgreSQL) | JS SDK 2.95.3 |
| Email | Resend | 6.9.2 |
| Styling | Tailwind CSS | 4.x |
| Icons | lucide-react | latest |
| Utilities | clsx, date-fns | latest |
| Deployment Target | Vercel | Serverless |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                       Vercel Edge                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ Landing  │ │Dashboard │ │ Pricing  │ │ Connect    │  │
│  │ page.tsx │ │ pages/   │ │ page.tsx │ │ Stripe     │  │
│  └──────────┘ └────┬─────┘ └──────────┘ └─────┬──────┘  │
│                    │                           │         │
│  ┌─────────────────┴───────────────────────────┴──────┐  │
│  │              API Routes (server)                    │  │
│  │  /api/webhooks/stripe       ← Stripe events        │  │
│  │  /api/dashboard             ← Dashboard data        │  │
│  │  /api/connect-stripe        ← Stripe Connect OAuth  │  │
│  │  /api/connect-stripe/callback                       │  │
│  │  /api/create-setup-intent                           │  │
│  │  /api/update-payment-method                         │  │
│  │  /api/cron/process-emails   ← Vercel Cron           │  │
│  │  /api/cron/payment-retries  ← Vercel Cron           │  │
│  └──────────┬──────────────────┬───────────────────────┘  │
└─────────────┼──────────────────┼─────────────────────────┘
              │                  │
    ┌─────────▼──────┐  ┌───────▼────────┐
    │   Supabase     │  │    Stripe      │
    │  (PostgreSQL)  │  │   (Payments)   │
    └────────────────┘  └────────────────┘
              │
    ┌─────────▼──────┐
    │    Resend      │
    │   (Email)      │
    └────────────────┘
```

---

## 4. Database Schema

**4 tables** in Supabase PostgreSQL. Schema file: `supabase/schema.sql`

### `customers`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| email | TEXT | Unique, not null |
| stripe_customer_id | TEXT | Unique |
| subscription_status | TEXT | `active` · `past_due` · `canceled` · `trialing` · `unpaid` |
| subscription_id | TEXT | Stripe subscription ID |
| current_period_end | TIMESTAMPTZ | Subscription period end |
| **mrr_cents** | INTEGER | Monthly recurring revenue in cents |
| **risk_status** | TEXT | `healthy` · `at_risk` · `recovered` · `lost` · `churned` · `pending` |
| **issue_type** | TEXT | Human-readable issue classification |
| **trial_ends_at** | TIMESTAMPTZ | Trial expiration date |
| **has_payment_method** | BOOLEAN | Whether customer has payment method on file |
| created_at | TIMESTAMPTZ | Auto |
| updated_at | TIMESTAMPTZ | Auto (trigger) |

### `payment_events`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| stripe_event_id | TEXT | Unique — idempotency key |
| event_type | TEXT | e.g. `invoice.payment_failed` |
| customer_id | UUID (FK) | → customers.id |
| amount | INTEGER | In cents |
| currency | TEXT | Default `usd` |
| status | TEXT | `succeeded` · `failed` · `pending` |
| metadata | JSONB | Flexible extra data |
| created_at | TIMESTAMPTZ | Auto |

### `email_queue`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| customer_id | UUID (FK) | → customers.id |
| email_type | TEXT | e.g. `payment_failed_1`, `trial_expiring`, `payment_recovered` |
| to_email | TEXT | Recipient |
| subject | TEXT | Email subject |
| body | TEXT | HTML body |
| status | TEXT | `pending` · `sent` · `failed` |
| scheduled_for | TIMESTAMPTZ | When to send |
| sent_at | TIMESTAMPTZ | When actually sent |
| attempts | INTEGER | Send attempts so far |
| max_attempts | INTEGER | Default 3 |
| created_at | TIMESTAMPTZ | Auto |

### `payment_retries`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| customer_id | UUID (FK) | → customers.id |
| stripe_invoice_id | TEXT | Invoice to retry |
| status | TEXT | `pending` · `retrying` · `succeeded` · `exhausted` |
| attempts | INTEGER | Retry count |
| max_attempts | INTEGER | Default 4 |
| next_retry_at | TIMESTAMPTZ | Next scheduled retry |
| last_error | TEXT | Last failure reason |
| created_at | TIMESTAMPTZ | Auto |
| updated_at | TIMESTAMPTZ | Auto (trigger) |

**Indexes:** `stripe_customer_id`, `customer_id` on events, `stripe_event_id`, email queue `(status, scheduled_for)`, retries `(status, next_retry_at)`, **`risk_status`**.

**RLS:** Enabled on all tables. Service role has full access via policy.

---

## 5. File Structure

```
payguard/
├── src/
│   ├── app/
│   │   ├── layout.tsx                         # Root layout (fonts, metadata)
│   │   ├── page.tsx                           # Landing page (marketing + sample preview)
│   │   ├── globals.css                        # Tailwind + CSS custom properties
│   │   ├── pricing/page.tsx                   # 3-tier pricing page
│   │   ├── security/page.tsx                  # Security & compliance page
│   │   ├── connect-stripe/page.tsx            # Stripe Connect onboarding page
│   │   ├── api/
│   │   │   ├── webhooks/stripe/route.ts       # Stripe webhook handler (7 events)
│   │   │   ├── dashboard/route.ts             # Dashboard data (+ demo mode)
│   │   │   ├── connect-stripe/route.ts        # Stripe Connect OAuth initiation
│   │   │   ├── connect-stripe/callback/route.ts # OAuth callback
│   │   │   ├── create-setup-intent/route.ts
│   │   │   ├── update-payment-method/route.ts
│   │   │   └── cron/
│   │   │       ├── process-emails/route.ts
│   │   │       └── payment-retries/route.ts
│   │   ├── dashboard/
│   │   │   ├── layout.tsx                     # Dashboard shell + sidebar
│   │   │   ├── page.tsx                       # Revenue Leakage dashboard
│   │   │   ├── customers/page.tsx             # Customer list + MRR/risk/issues
│   │   │   ├── emails/page.tsx
│   │   │   ├── events/page.tsx
│   │   │   └── retries/page.tsx
│   │   └── update-card/
│   │       └── [customerId]/page.tsx          # Self-service card update
│   ├── components/
│   │   ├── sidebar.tsx                        # Dashboard navigation + Connect Stripe
│   │   └── ui.tsx                             # StatCard, StatusBadge, RiskBadge, Spinner, DataTable
│   ├── lib/
│   │   ├── constants.ts                       # Retry delays, email sequence, issue types, pricing plans
│   │   ├── demo-data.ts                       # 12 sample customers + revenue metrics for demo mode
│   │   ├── stripe.ts                          # Stripe client + webhook verification
│   │   ├── resend.ts                          # Resend email client
│   │   ├── supabase/
│   │   │   ├── client.ts                      # Browser Supabase client
│   │   │   └── server.ts                      # Server Supabase client (service role)
│   │   ├── services/
│   │   │   ├── customer-service.ts            # CRUD + MRR sync + risk tracking
│   │   │   ├── payment-event-service.ts       # Event logging + idempotency
│   │   │   ├── email-service.ts               # Queue, sequences, processing
│   │   │   ├── retry-service.ts               # Schedule, process, backoff
│   │   │   └── revenue-service.ts             # Revenue metrics + issue classification + risk computation
│   │   └── emails/
│   │       └── templates.ts                   # HTML email templates
│   ├── middleware.ts
│   └── types/
│       └── database.ts                        # Supabase Database type + Customer/RiskStatus aliases
├── supabase/
│   └── schema.sql                             # Full database DDL (v2 with MRR/risk columns)
├── vercel.json                                # Cron schedule configuration
├── CONSTITUTION.md                            # This document
├── .env.local                                 # Secrets (not committed)
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

**Total:** ~35 source files · ~5,500 lines

---

## 6. Core Flows

### 6.1 Payment Failed → Recovery Flow

```
Stripe: invoice.payment_failed
  │
  ▼
Webhook Route → Upsert customer (sync MRR) → Log event
  │
  ├── Update subscription_status → "past_due"
  ├── Update risk_status → "at_risk"
  ├── Classify issue → e.g. "Failed renewal (3rd retry)"
  ├── Schedule smart retry (exponential backoff)
  └── Queue 3-email dunning sequence:
        Email 1: Immediate — "Your payment failed"
        Email 2: +48 hours — "Action required"
        Email 3: +120 hours — "Final notice"
```

### 6.2 Payment Succeeded → Recovery Confirmation

```
Stripe: invoice.payment_succeeded
  │
  ▼
Webhook Route → Log event
  │
  ├── Cancel pending failure emails
  ├── Cancel pending retries
  ├── Send recovery confirmation email
  ├── Update subscription_status → "active"
  └── Update risk_status → "recovered"
```

### 6.3 Trial Expiring → Proactive Monitoring

```
Stripe: customer.subscription.trial_will_end
  │
  ▼
Webhook Route → Upsert customer
  │
  ├── Check if payment method exists
  ├── If no payment method:
  │     ├── risk_status → "at_risk"
  │     ├── issue_type → "Trial expiring (no card)"
  │     └── Queue trial_expiring email
  └── If payment method exists:
        └── risk_status → "healthy"
```

### 6.4 Smart Retry Schedule

| Attempt | Delay | Cumulative |
|---------|-------|------------|
| 1st | 24 hours | Day 1 |
| 2nd | 72 hours | Day 4 |
| 3rd | 120 hours | Day 9 |
| 4th | 168 hours | Day 16 (final) |

After 4 failed attempts → status set to `exhausted`.

### 6.5 Self-Service Card Update

```
Customer clicks link in email
  → /update-card/[customerId]
  → Stripe Elements (SetupIntent)
  → /api/update-payment-method
  → Sets new default payment method
```

### 6.6 Demo Mode

When Supabase URL is a placeholder (`your-project.supabase.co`), the dashboard automatically switches to demo mode:
- Shows 12 realistic sample customers with MRR, risk status, and issues
- Displays pre-computed revenue metrics ($4,280 at risk, $1,890 recovered, etc.)
- "Connect Stripe to run a free scan" CTA shown

---

## 7. Revenue Metrics System

### Revenue Leakage Categories

| Metric | Description | Source |
|--------|-------------|--------|
| **Revenue at Risk** | MRR from `at_risk` + `pending` customers | Sum of mrr_cents |
| **Recovered** | MRR from customers who were at_risk → recovered | Sum of mrr_cents |
| **Permanently Lost** | MRR from `lost` + `churned` customers | Sum of mrr_cents |
| **Silent Expirations** | MRR from trials that expired without converting | Sum of mrr_cents where trial expired without payment method |
| **Total MRR** | Sum of all active subscription MRR | Sum of mrr_cents where status = active |

### Issue Classification Engine

| Issue Type | Trigger |
|-----------|---------|
| Failed renewal (Nth retry) | `past_due` with N retry attempts |
| Expired card | `past_due` with no active retries |
| Trial expiring (no card) | `trialing` with no payment method, near expiry |
| Trial expired (no card) | Trial ended without converting |
| Canceled post-failure | Subscription canceled after payment failures |
| Voluntary churn | Customer-initiated cancellation |
| Payment recovered | Was at risk, now recovered |

### Risk Status Computation

| Status | Condition |
|--------|-----------|
| `healthy` | Active subscription, no issues |
| `at_risk` | Past due, or trialing without payment method |
| `recovered` | Was at risk, payment now succeeded |
| `lost` | Trial expired without converting |
| `churned` | Subscription canceled |
| `pending` | Past due, retry in progress |

---

## 8. Stripe Webhook Events Handled

| Event | Handler | Action |
|-------|---------|--------|
| `invoice.payment_succeeded` | `handlePaymentSucceeded` | Cancel retries/emails, confirm recovery, risk → recovered |
| `invoice.payment_failed` | `handlePaymentFailed` | Schedule retry, queue emails, sync MRR, risk → at_risk |
| `customer.subscription.updated` | `handleSubscriptionUpdated` | Sync status + MRR from subscription items |
| `customer.subscription.deleted` | `handleSubscriptionDeleted` | Mark canceled, cancel pending actions |
| **`customer.subscription.trial_will_end`** | `handleTrialWillEnd` | Check payment method, mark at_risk if none |
| `customer.created` | `handleCustomerUpsert` | Upsert + fetch active subscription for MRR |
| `customer.updated` | `handleCustomerUpsert` | Upsert + fetch active subscription for MRR |

---

## 9. API Routes

| Route | Method | Auth | Purpose |
|-------|--------|------|---------|
| `/api/webhooks/stripe` | POST | Stripe signature | Webhook receiver |
| `/api/dashboard` | GET | None (internal) | Dashboard data + revenue metrics (+ demo mode) |
| `/api/connect-stripe` | GET | None | Redirect to Stripe OAuth |
| `/api/connect-stripe/callback` | GET | None | Handle OAuth callback |
| `/api/create-setup-intent` | POST | None | Create Stripe SetupIntent |
| `/api/update-payment-method` | POST | None | Set default payment method |
| `/api/cron/process-emails` | GET | `CRON_SECRET` | Process email queue |
| `/api/cron/payment-retries` | GET | `CRON_SECRET` | Process payment retries |

---

## 10. Pages

| Route | Type | Purpose |
|-------|------|---------|
| `/` | Static | Landing page with sample data preview, feature grid, how-it-works |
| `/pricing` | Static | 3-tier pricing (Starter $0, Growth $49/mo, Scale $149/mo) |
| `/security` | Static | Security practices, compliance badges, trust signals |
| `/connect-stripe` | Client | Stripe Connect onboarding with permissions breakdown |
| `/dashboard` | Client | Revenue Leakage dashboard (4 metric cards + issues table) |
| `/dashboard/customers` | Client | Customer table with MRR, risk badges, issue type, filters |
| `/dashboard/emails` | Client | Email queue management |
| `/dashboard/events` | Client | Payment event log |
| `/dashboard/retries` | Client | Retry status tracking |
| `/update-card/[customerId]` | Client | Self-service card update (Stripe Elements) |

---

## 11. Pricing Plans

| Plan | Price | Customers | Features |
|------|-------|-----------|----------|
| **Starter** | Free | Up to 100 | Basic recovery, email notifications, webhook processing |
| **Growth** | $49/mo | Up to 1,000 | Everything in Starter + smart retries, custom emails, analytics |
| **Scale** | $149/mo | Unlimited | Everything in Growth + priority support, API access, custom integrations |

---

## 12. Environment Variables

| Variable | Required | Where to Get |
|----------|----------|-------------|
| `STRIPE_SECRET_KEY` | ✅ | Stripe Dashboard → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | ✅ | Stripe Dashboard → Webhooks → Signing secret |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | ✅ | Stripe Dashboard → API keys |
| `STRIPE_CONNECT_CLIENT_ID` | Optional | Stripe Dashboard → Connect → Settings |
| `NEXT_PUBLIC_STRIPE_CONNECT_URL` | Optional | Your Stripe Connect OAuth URL |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase → Settings → API |
| `RESEND_API_KEY` | ✅ | Resend → API Keys |
| `CRON_SECRET` | ✅ | Self-generated (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_APP_URL` | ✅ | Your deployment URL |

---

## 13. Design Decisions & Conventions

1. **Server-only Supabase access** — All DB operations go through service-role client in API routes.

2. **Explicit return types on services** — All service functions use TypeScript type aliases with explicit casts to avoid Supabase `{}` type resolution.

3. **Idempotent webhook processing** — Every Stripe event checked against `payment_events.stripe_event_id` before processing.

4. **Stripe SDK v20 compatibility** — Uses `invoice.parent?.subscription_details?.subscription` instead of removed `invoice.subscription`. Avoids `Subscription.current_period_end` (removed in v20).

5. **Email queue pattern** — Emails queued with `scheduled_for` timestamp, processed by cron. Enables delayed sequences and delivery retries.

6. **Exponential backoff retries** — `[24h, 72h, 120h, 168h]` delays. Max 4 attempts.

7. **Component library** — Shared primitives in `ui.tsx`: `StatCard`, `StatusBadge`, `RiskBadge`, `Spinner`, `DataTable`.

8. **No auth yet** — Dashboard unauthenticated. Cron endpoints protected by `CRON_SECRET`.

9. **Demo mode** — When Supabase credentials are placeholders, dashboard returns realistic sample data with 12 customers and pre-computed metrics.

10. **Revenue-first metrics** — Dashboard leads with dollar amounts (Revenue at Risk, Recovered, Lost) rather than counts.

11. **Risk status is computed, not manual** — `computeRiskStatus()` derives risk from subscription state, retry state, trial info, and payment method presence.

12. **Issue classification is human-readable** — `classifyIssue()` produces strings like "Failed renewal (3rd retry)" or "Trial expired (no card)".

---

## 14. Cron Schedule (Vercel)

| Job | Schedule | Endpoint |
|-----|----------|----------|
| Process email queue | Every 5 minutes | `/api/cron/process-emails` |
| Process payment retries | Every 15 minutes | `/api/cron/payment-retries` |

---

## 15. Known Limitations & Future Work

- [ ] **No authentication** — Dashboard is open; needs auth layer
- [ ] **No unit/integration tests** — Test suite not yet created
- [ ] **Resend domain verification** — Need verified domain for production emails
- [ ] **Supabase credentials** — Still using placeholder values in `.env.local`
- [ ] **Middleware deprecation** — Next.js 16 deprecated `middleware.ts`; migrate to `proxy`
- [ ] **Stripe Connect persistence** — OAuth tokens stored in logs only; need DB persistence
- [ ] **No customer self-service portal** — Only card update exists
- [ ] **No rate limiting** — API routes need rate limiting for production
- [ ] **No logging/observability** — Add structured logging (Axiom, Sentry)
- [ ] **No CI/CD pipeline** — Add GitHub Actions for lint, typecheck, build
- [ ] **No charts/graphs** — Revenue trend visualization (e.g., Recharts)

---

## 16. Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2026-02-13 | **0.2.0** | **Revenue Visibility Upgrade (v2).** Added: Revenue Leakage dashboard with 4 metric cards (At Risk, Recovered, Lost, Silent Expirations). Subscription issues table with MRR, risk badges, issue classification. Demo mode with 12 sample customers. Revenue metrics service (`revenue-service.ts`). Issue classification engine (7 issue types). Risk status system (6 risk levels). Trial expiration monitoring (`trial_will_end` webhook). MRR tracking per customer. Pricing page (3 tiers). Security & compliance page. Stripe Connect OAuth flow. Updated landing page with sample data preview and LeakGuard-style positioning. `RiskBadge` component. Customer filters by risk status. Updated schema with `mrr_cents`, `risk_status`, `issue_type`, `trial_ends_at`, `has_payment_method` columns. 19 routes, 0 TypeScript errors, clean production build. |
| 2026-02-13 | 0.1.0 | **Initial release** — Full project scaffold: Stripe webhooks, Supabase backend, dunning email sequences, smart payment retries, dashboard UI, self-service card update, Vercel cron jobs. Fixed Stripe SDK v20 compatibility. Fixed Supabase return types. Clean TypeScript build. Pushed to GitHub at `spendgraphai/payguard`. |

---

*This document is the single source of truth for the PayGuard project. It will be updated with every significant change.*
