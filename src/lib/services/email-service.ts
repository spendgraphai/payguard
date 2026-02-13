import { supabaseAdmin } from "@/lib/supabase/server";
import { resend } from "@/lib/resend";
import { EMAIL_TEMPLATES } from "@/lib/emails/templates";
import { EMAIL_SEQUENCE, type EmailType } from "@/lib/constants";
import type { EmailQueueItem } from "@/types/database";

const FROM_EMAIL = "PayGuard <notifications@payguard.app>";

/**
 * Queue a single email for future delivery.
 */
export async function queueEmail(params: {
  customerId: string;
  emailType: EmailType;
  toEmail: string;
  subject: string;
  body: string;
  delayHours?: number;
}) {
  const scheduledFor = new Date(
    Date.now() + (params.delayHours ?? 0) * 60 * 60 * 1000
  ).toISOString();

  const { error } = await supabaseAdmin.from("email_queue").insert({
    customer_id: params.customerId,
    email_type: params.emailType,
    to_email: params.toEmail,
    subject: params.subject,
    body: params.body,
    scheduled_for: scheduledFor,
  });

  if (error) throw new Error(`Failed to queue email: ${error.message}`);
}

/**
 * Queue payment failure email sequence (3 escalating emails).
 */
export async function queuePaymentFailureSequence(params: {
  customerId: string;
  email: string;
  amount: string;
  currency: string;
  updateCardUrl: string;
}) {
  const templateData = {
    customerEmail: params.email,
    amount: params.amount,
    currency: params.currency,
    updateCardUrl: params.updateCardUrl,
  };

  const sequence: { type: EmailType; delayHours: number }[] = [
    { type: "payment_failed_1", delayHours: EMAIL_SEQUENCE.payment_failed_1 },
    { type: "payment_failed_2", delayHours: EMAIL_SEQUENCE.payment_failed_2 },
    { type: "payment_failed_3", delayHours: EMAIL_SEQUENCE.payment_failed_3 },
  ];

  for (const step of sequence) {
    const template = EMAIL_TEMPLATES[step.type];
    if (!template) continue;
    const { subject, html } = template(templateData);
    await queueEmail({
      customerId: params.customerId,
      emailType: step.type,
      toEmail: params.email,
      subject,
      body: html,
      delayHours: step.delayHours,
    });
  }
}

/**
 * Queue a recovery confirmation email.
 */
export async function queueRecoveryEmail(params: {
  customerId: string;
  email: string;
  amount: string;
  currency: string;
}) {
  const template = EMAIL_TEMPLATES.payment_recovered;
  if (!template) return;
  const { subject, html } = template({
    customerEmail: params.email,
    amount: params.amount,
    currency: params.currency,
  });
  await queueEmail({
    customerId: params.customerId,
    emailType: "payment_recovered",
    toEmail: params.email,
    subject,
    body: html,
  });
}

/**
 * Cancel pending failure emails for a customer (e.g., after payment recovered).
 */
export async function cancelPendingFailureEmails(customerId: string) {
  const { error } = await supabaseAdmin
    .from("email_queue")
    .delete()
    .eq("customer_id", customerId)
    .eq("status", "pending")
    .in("email_type", [
      "payment_failed_1",
      "payment_failed_2",
      "payment_failed_3",
    ]);

  if (error) console.error("Failed to cancel pending emails:", error.message);
}

/**
 * Process the email queue — send emails that are due (called by cron).
 */
export async function processEmailQueue(): Promise<{
  sent: number;
  failed: number;
  errors: string[];
}> {
  const now = new Date().toISOString();

  const { data: pendingEmails, error } = await supabaseAdmin
    .from("email_queue")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", now)
    .order("scheduled_for", { ascending: true })
    .limit(50);

  if (error) throw new Error(`Failed to fetch email queue: ${error.message}`);
  if (!pendingEmails || pendingEmails.length === 0) {
    return { sent: 0, failed: 0, errors: [] };
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const email of pendingEmails as EmailQueueItem[]) {
    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: email.to_email,
        subject: email.subject,
        html: email.body,
      });

      await supabaseAdmin
        .from("email_queue")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          attempts: email.attempts + 1,
        })
        .eq("id", email.id);

      sent++;
    } catch (err) {
      const attempts = email.attempts + 1;
      const newStatus =
        attempts >= email.max_attempts ? "failed" : "pending";

      await supabaseAdmin
        .from("email_queue")
        .update({ status: newStatus, attempts })
        .eq("id", email.id);

      const errMsg = err instanceof Error ? err.message : "Unknown error";
      errors.push(`Email ${email.id}: ${errMsg}`);
      failed++;
    }
  }

  return { sent, failed, errors };
}

/**
 * Get email stats for the dashboard.
 */
export async function getEmailStats() {
  const { data, error } = await supabaseAdmin
    .from("email_queue")
    .select("status, created_at, sent_at");

  if (error) throw new Error(`Failed to fetch email stats: ${error.message}`);

  const all = (data || []) as Array<{
    status: string;
    created_at: string;
    sent_at: string | null;
  }>;
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recent = all.filter((e) => new Date(e.created_at) >= sevenDaysAgo);

  return {
    total: all.length,
    pending: all.filter((e) => e.status === "pending").length,
    sent: all.filter((e) => e.status === "sent").length,
    failed: all.filter((e) => e.status === "failed").length,
    sentThisWeek: recent.filter((e) => e.status === "sent").length,
  };
}

/**
 * Get recent emails.
 */
export async function getRecentEmails(limit = 50) {
  const { data, error } = await supabaseAdmin
    .from("email_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch emails: ${error.message}`);
  return data || [];
}
