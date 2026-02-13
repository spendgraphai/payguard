# PayGuard — Project Constitution

> **Living document.** Updated every time the codebase changes.
> Last updated: **2026-02-13** · Version **0.1.0**

---

## 1. Mission

PayGuard is an automated **payment recovery & dunning SaaS** that helps subscription businesses reduce involuntary churn. It intercepts failed Stripe payments, executes intelligent retry logic with exponential backoff, and delivers escalating email sequences to prompt customers to update their payment methods — all fully automated.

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
┌─────────────────────────────────────────────────────┐
│                     Vercel Edge                      │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │ Landing  │  │Dashboard │  │  Update Card Page  │  │
│  │  page.tsx │  │  pages/  │  │ /update-card/[id] │  │
│  └──────────┘  └────┬─────┘  └────────┬──────────┘  │
│                     │                  │              │
│  ┌──────────────────┴──────────────────┴───────────┐ │
│  │              API Routes (server)                 │ │
│  │  /api/webhooks/stripe    ← Stripe events        │ │
│  │  /api/dashboard          ← Dashboard data       │ │
│  │  /api/create-setup-intent                       │ │
│  │  /api/update-payment-method                     │ │
│  │  /api/cron/process-emails   ← Vercel Cron       │ │
│  │  /api/cron/payment-retries  ← Vercel Cron       │ │
│  └──────────┬──────────────────┬───────────────────┘ │
└─────────────┼──────────────────┼─────────────────────┘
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
| email_type | TEXT | e.g. `payment_failed_1`, `payment_recovered` |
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

**Indexes:** `stripe_customer_id`, `customer_id` on events, `stripe_event_id`, email queue `(status, scheduled_for)`, retries `(status, next_retry_at)`.

**RLS:** Enabled on all tables. Service role has full access via policy.

---

## 5. File Structure

```
payguard/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout (fonts, metadata)
│   │   ├── page.tsx                      # Landing page (marketing)
│   │   ├── globals.css                   # Tailwind + CSS custom properties
│   │   ├── api/
│   │   │   ├── webhooks/stripe/route.ts  # Stripe webhook handler (6 events)
│   │   │   ├── dashboard/route.ts        # Aggregated dashboard data
│   │   │   ├── create-setup-intent/route.ts
│   │   │   ├── update-payment-method/route.ts
│   │   │   └── cron/
│   │   │       ├── process-emails/route.ts   # Email queue processor
│   │   │       └── payment-retries/route.ts  # Retry processor
│   │   ├── dashboard/
│   │   │   ├── layout.tsx                # Dashboard shell + sidebar
│   │   │   ├── page.tsx                  # Overview metrics
│   │   │   ├── customers/page.tsx
│   │   │   ├── emails/page.tsx
│   │   │   ├── events/page.tsx
│   │   │   └── retries/page.tsx
│   │   └── update-card/
│   │       └── [customerId]/page.tsx     # Self-service card update
│   ├── components/
│   │   ├── sidebar.tsx                   # Dashboard navigation
│   │   └── ui.tsx                        # Shared UI primitives (Card, Badge, etc.)
│   ├── lib/
│   │   ├── constants.ts                  # Retry delays, email sequence timing
│   │   ├── stripe.ts                     # Stripe client + webhook verification
│   │   ├── resend.ts                     # Resend email client
│   │   ├── supabase/
│   │   │   ├── client.ts                 # Browser Supabase client
│   │   │   └── server.ts                 # Server Supabase client (service role)
│   │   ├── services/
│   │   │   ├── customer-service.ts       # CRUD + subscription status
│   │   │   ├── payment-event-service.ts  # Event logging + idempotency
│   │   │   ├── email-service.ts          # Queue, sequences, processing
│   │   │   └── retry-service.ts          # Schedule, process, backoff
│   │   └── emails/
│   │       └── templates.ts              # HTML email templates
│   ├── middleware.ts                      # Route protection (deprecated in Next 16)
│   └── types/
│       └── database.ts                   # Supabase Database type + aliases
├── supabase/
│   └── schema.sql                        # Full database DDL
├── vercel.json                           # Cron schedule configuration
├── .env.local                            # Secrets (not committed)
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

---

## 6. Core Flows

### 6.1 Payment Failed → Recovery Flow

```
Stripe: invoice.payment_failed
  │
  ▼
Webhook Route → Upsert customer → Log event
  │
  ├── Update subscription_status → "past_due"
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
  └── Update subscription_status → "active"
```

### 6.3 Smart Retry Schedule

| Attempt | Delay | Cumulative |
|---------|-------|------------|
| 1st | 24 hours | Day 1 |
| 2nd | 72 hours | Day 4 |
| 3rd | 120 hours | Day 9 |
| 4th | 168 hours | Day 16 (final) |

After 4 failed attempts → status set to `exhausted`.

### 6.4 Self-Service Card Update

```
Customer clicks link in email
  → /update-card/[customerId]
  → Stripe Elements (SetupIntent)
  → /api/update-payment-method
  → Sets new default payment method
```

---

## 7. Stripe Webhook Events Handled

| Event | Handler | Action |
|-------|---------|--------|
| `invoice.payment_succeeded` | `handlePaymentSucceeded` | Cancel retries/emails, confirm recovery |
| `invoice.payment_failed` | `handlePaymentFailed` | Schedule retry, queue email sequence |
| `customer.subscription.updated` | `handleSubscriptionUpdated` | Sync subscription status |
| `customer.subscription.deleted` | `handleSubscriptionDeleted` | Mark canceled, cancel pending actions |
| `customer.created` | `handleCustomerUpsert` | Upsert customer record |
| `customer.updated` | `handleCustomerUpsert` | Upsert customer record |

---

## 8. API Routes

| Route | Method | Auth | Purpose |
|-------|--------|------|---------|
| `/api/webhooks/stripe` | POST | Stripe signature | Webhook receiver |
| `/api/dashboard` | GET | None (internal) | Dashboard aggregate data |
| `/api/create-setup-intent` | POST | None | Create Stripe SetupIntent |
| `/api/update-payment-method` | POST | None | Set default payment method |
| `/api/cron/process-emails` | GET | `CRON_SECRET` | Process email queue |
| `/api/cron/payment-retries` | GET | `CRON_SECRET` | Process payment retries |

---

## 9. Environment Variables

| Variable | Required | Where to Get |
|----------|----------|-------------|
| `STRIPE_SECRET_KEY` | ✅ | Stripe Dashboard → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | ✅ | Stripe Dashboard → Webhooks → Signing secret |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | ✅ | Stripe Dashboard → API keys |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase → Settings → API |
| `RESEND_API_KEY` | ✅ | Resend → API Keys |
| `CRON_SECRET` | ✅ | Self-generated (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_APP_URL` | ✅ | Your deployment URL |

---

## 10. Design Decisions & Conventions

1. **Server-only Supabase access** — All DB operations go through service-role client in server-side API routes. The anon client is available for future client-side features but not actively used yet.

2. **Explicit return types on services** — All service functions use TypeScript type aliases (`Customer`, `PaymentRetry`, `EmailQueueItem`) with explicit casts from Supabase generics to avoid `{}` type resolution.

3. **Idempotent webhook processing** — Every Stripe event is checked against `payment_events.stripe_event_id` before processing to prevent duplicate handling.

4. **Stripe SDK v20 compatibility** — Uses `invoice.parent?.subscription_details?.subscription` instead of the removed `invoice.subscription`. Avoids `Subscription.current_period_end` (removed in v20).

5. **Email queue pattern** — Emails aren't sent inline. They're queued to `email_queue` with a `scheduled_for` timestamp and processed by a cron job. This enables delayed sequences and retry logic for email delivery itself.

6. **Exponential backoff retries** — Payment retries follow `[24h, 72h, 120h, 168h]` delays. Max 4 attempts before marking `exhausted`.

7. **Component library** — Shared primitives in `src/components/ui.tsx` (Card, Badge, Button, StatCard, Table). Dashboard uses a sidebar layout.

8. **No auth yet** — Dashboard is unauthenticated. Cron endpoints are protected by `CRON_SECRET` header. Future: add Supabase Auth or NextAuth.

---

## 11. Cron Schedule (Vercel)

Defined in `vercel.json`:

| Job | Schedule | Endpoint |
|-----|----------|----------|
| Process email queue | Every 5 minutes | `/api/cron/process-emails` |
| Process payment retries | Every 15 minutes | `/api/cron/payment-retries` |

---

## 12. Known Limitations & Future Work

- [ ] **No authentication** — Dashboard is open; needs auth layer
- [ ] **No unit/integration tests** — Test suite not yet created
- [ ] **Resend domain verification** — Need verified domain for production emails
- [ ] **Supabase credentials** — Still using placeholder values in `.env.local`
- [ ] **Middleware deprecation** — Next.js 16 deprecated `middleware.ts`; migrate to `proxy`
- [ ] **No customer self-service portal** — Only card update exists; no billing history
- [ ] **No Stripe Customer Portal integration** — Could add as alternative card update flow
- [ ] **No rate limiting** — API routes need rate limiting for production
- [ ] **No logging/observability** — Add structured logging (e.g., Axiom, Sentry)
- [ ] **No CI/CD pipeline** — Add GitHub Actions for lint, typecheck, build

---

## 13. Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2026-02-13 | 0.1.0 | **Initial release** — Full project scaffold: Stripe webhooks, Supabase backend, dunning email sequences, smart payment retries, dashboard UI, self-service card update, Vercel cron jobs. Fixed Stripe SDK v20 compatibility (`Invoice.subscription` removal, `Subscription.current_period_end` removal). Fixed Supabase return types with explicit `Customer`, `PaymentRetry`, `EmailQueueItem` type casts. Clean TypeScript build (0 errors). Pushed to GitHub at `spendgraphai/payguard`. |

---

*This document is the single source of truth for the PayGuard project. It will be updated with every significant change.*
