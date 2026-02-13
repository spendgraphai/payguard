/**
 * Retry schedule: delay in hours after each failed attempt.
 * Attempt 1 → wait 24h, Attempt 2 → wait 72h, Attempt 3 → wait 120h, Attempt 4 → final
 */
export const RETRY_DELAYS_HOURS = [24, 72, 120, 168];
export const MAX_RETRY_ATTEMPTS = 4;
export const MAX_EMAIL_ATTEMPTS = 3;

/**
 * Email sequence delays (hours after initial failure).
 */
export const EMAIL_SEQUENCE = {
  payment_failed_1: 0,      // Immediate
  payment_failed_2: 48,     // 2 days later
  payment_failed_3: 120,    // 5 days later
  payment_recovered: 0,     // Immediate on recovery
  card_expiring: 0,         // Immediate on detection
  subscription_canceled: 0, // Immediate
} as const;

export type EmailType = keyof typeof EMAIL_SEQUENCE;

export const APP_NAME = "PayGuard";
export const SUPPORT_EMAIL = "support@payguard.app";
