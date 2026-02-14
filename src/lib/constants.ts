/**
 * Retry schedule: delay in hours after each failed attempt.
 */
export const RETRY_DELAYS_HOURS = [24, 72, 120, 168];
export const MAX_RETRY_ATTEMPTS = 4;
export const MAX_EMAIL_ATTEMPTS = 3;

/**
 * Email sequence delays (hours after initial failure).
 */
export const EMAIL_SEQUENCE = {
  payment_failed_1: 0,
  payment_failed_2: 48,
  payment_failed_3: 120,
  payment_recovered: 0,
  card_expiring: 0,
  subscription_canceled: 0,
  trial_expiring: 0,
  trial_expired: 0,
} as const;

export type EmailType = keyof typeof EMAIL_SEQUENCE;

export const APP_NAME = "PayGuard";
export const SUPPORT_EMAIL = "support@payguard.app";

/**
 * Issue type classifications for the subscription issues table.
 */
export const ISSUE_TYPES = {
  FAILED_RENEWAL: "Failed renewal",
  TRIAL_EXPIRED_NO_CARD: "Trial expired (no card)",
  PAYMENT_RECOVERED: "Payment recovered",
  CANCELED_POST_FAILURE: "Canceled post-failure",
  CARD_EXPIRING: "Card expiring soon",
  TRIAL_ENDING: "Trial ending soon",
  SUBSCRIPTION_CANCELED: "Subscription canceled",
} as const;

export type IssueType = (typeof ISSUE_TYPES)[keyof typeof ISSUE_TYPES];

/**
 * Pricing plans
 */
export const PRICING_PLANS = [
  {
    name: "Starter",
    price: 0,
    period: "forever",
    description: "For side projects and early-stage startups",
    features: [
      "Up to 50 customers",
      "Basic dunning emails",
      "Manual retry",
      "7-day event history",
      "Community support",
    ],
    cta: "Get Started Free",
    highlighted: false,
  },
  {
    name: "Growth",
    price: 49,
    period: "month",
    description: "For growing SaaS businesses",
    features: [
      "Up to 2,000 customers",
      "Smart retry with backoff",
      "3-step email sequences",
      "Revenue leakage dashboard",
      "Self-serve card update page",
      "30-day event history",
      "Email support",
    ],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    name: "Scale",
    price: 149,
    period: "month",
    description: "For scaling companies with serious revenue",
    features: [
      "Unlimited customers",
      "Advanced retry strategies",
      "Custom email templates",
      "Revenue analytics & reporting",
      "Stripe Connect integration",
      "Unlimited event history",
      "Priority support",
      "Custom webhooks",
    ],
    cta: "Start Free Trial",
    highlighted: false,
  },
] as const;
