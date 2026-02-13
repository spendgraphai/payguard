import { APP_NAME, SUPPORT_EMAIL } from "@/lib/constants";

interface EmailTemplateData {
  customerEmail: string;
  customerName?: string;
  amount?: string;
  currency?: string;
  updateCardUrl?: string;
  invoiceUrl?: string;
  attempt?: number;
}

function formatAmount(amount?: string, currency?: string): string {
  if (!amount) return "";
  const num = parseFloat(amount) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "usd",
  }).format(num);
}

function baseWrapper(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a2e; margin: 0; padding: 0; background: #f5f5f7; }
    .container { max-width: 580px; margin: 0 auto; padding: 40px 20px; }
    .card { background: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .logo { font-size: 20px; font-weight: 700; color: #1a1a2e; letter-spacing: -0.5px; margin-bottom: 32px; }
    .logo span { color: #3b82f6; }
    h1 { font-size: 22px; font-weight: 700; margin: 0 0 16px; color: #1a1a2e; }
    p { margin: 0 0 16px; color: #4a4a68; font-size: 15px; }
    .btn { display: inline-block; background: #3b82f6; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; margin: 8px 0 24px; }
    .btn-danger { background: #ef4444; }
    .btn-success { background: #10b981; }
    .footer { text-align: center; margin-top: 32px; font-size: 13px; color: #9ca3af; }
    .amount { font-size: 28px; font-weight: 700; color: #1a1a2e; margin: 16px 0; }
    .divider { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
    .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0; }
    .success { background: #d1fae5; border-left: 4px solid #10b981; padding: 12px 16px; border-radius: 0 8px 8px 0; margin: 16px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="logo">Pay<span>Guard</span></div>
      ${content}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.</p>
      <p>Questions? Contact <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
    </div>
  </div>
</body>
</html>`;
}

export function paymentFailed1(data: EmailTemplateData): { subject: string; html: string } {
  const amount = formatAmount(data.amount, data.currency);
  return {
    subject: `Action required: Your payment of ${amount} failed`,
    html: baseWrapper(`
      <h1>Your payment didn't go through</h1>
      <div class="warning">
        <p style="margin:0;color:#92400e;font-weight:600;">Payment of ${amount} was declined</p>
      </div>
      <p>Hi${data.customerName ? ` ${data.customerName}` : ""},</p>
      <p>We attempted to charge your card for ${amount}, but the payment was declined by your bank. This can happen for several reasons — expired card, insufficient funds, or bank security rules.</p>
      <p>Please update your payment method to keep your subscription active:</p>
      ${data.updateCardUrl ? `<a href="${data.updateCardUrl}" class="btn btn-danger">Update Payment Method</a>` : ""}
      <p>We'll retry the payment automatically, but updating your card ensures uninterrupted service.</p>
    `),
  };
}

export function paymentFailed2(data: EmailTemplateData): { subject: string; html: string } {
  const amount = formatAmount(data.amount, data.currency);
  return {
    subject: `⚠️ Second notice: Payment of ${amount} still failing`,
    html: baseWrapper(`
      <h1>We still can't process your payment</h1>
      <div class="warning">
        <p style="margin:0;color:#92400e;font-weight:600;">2nd attempt failed — action needed</p>
      </div>
      <p>Hi${data.customerName ? ` ${data.customerName}` : ""},</p>
      <p>We've now tried twice to collect your payment of ${amount}, but your card continues to be declined.</p>
      <p><strong>Your subscription will be canceled if we can't collect payment soon.</strong></p>
      <p>It only takes 30 seconds to update your card:</p>
      ${data.updateCardUrl ? `<a href="${data.updateCardUrl}" class="btn btn-danger">Update Card Now</a>` : ""}
      <hr class="divider">
      <p style="font-size:13px;color:#6b7280;">If you believe this is an error, contact your bank or reply to this email.</p>
    `),
  };
}

export function paymentFailed3(data: EmailTemplateData): { subject: string; html: string } {
  const amount = formatAmount(data.amount, data.currency);
  return {
    subject: `🚨 Final notice: Your subscription will be canceled`,
    html: baseWrapper(`
      <h1>Final notice before cancellation</h1>
      <div class="warning">
        <p style="margin:0;color:#92400e;font-weight:600;">This is your last chance to keep your subscription</p>
      </div>
      <p>Hi${data.customerName ? ` ${data.customerName}` : ""},</p>
      <p>We've been unable to collect your payment of ${amount} after multiple attempts. <strong>Your subscription will be canceled within 48 hours</strong> unless you update your payment method.</p>
      <p>You'll lose access to all features when your subscription ends.</p>
      ${data.updateCardUrl ? `<a href="${data.updateCardUrl}" class="btn btn-danger">Save My Subscription</a>` : ""}
      <hr class="divider">
      <p style="font-size:13px;color:#6b7280;">After cancellation, you'll need to re-subscribe to regain access.</p>
    `),
  };
}

export function paymentRecovered(data: EmailTemplateData): { subject: string; html: string } {
  const amount = formatAmount(data.amount, data.currency);
  return {
    subject: `✅ Payment successful — you're all set!`,
    html: baseWrapper(`
      <h1>Payment received!</h1>
      <div class="success">
        <p style="margin:0;color:#065f46;font-weight:600;">Your payment of ${amount} was successful</p>
      </div>
      <p>Hi${data.customerName ? ` ${data.customerName}` : ""},</p>
      <p>Great news — your payment of ${amount} has been processed successfully. Your subscription is active and fully up to date.</p>
      <p>No further action is needed on your part. Thank you for being a valued customer!</p>
    `),
  };
}

export function subscriptionCanceled(data: EmailTemplateData): { subject: string; html: string } {
  return {
    subject: `Your ${APP_NAME} subscription has been canceled`,
    html: baseWrapper(`
      <h1>Subscription canceled</h1>
      <p>Hi${data.customerName ? ` ${data.customerName}` : ""},</p>
      <p>Your subscription has been canceled. We're sorry to see you go.</p>
      <p>If this was due to a payment issue, you can resubscribe at any time with an updated payment method:</p>
      ${data.updateCardUrl ? `<a href="${data.updateCardUrl}" class="btn">Resubscribe</a>` : ""}
      <p>Your data will be retained for 30 days in case you change your mind.</p>
      <hr class="divider">
      <p style="font-size:13px;color:#6b7280;">We'd love your feedback — reply to this email and let us know how we can improve.</p>
    `),
  };
}

export const EMAIL_TEMPLATES: Record<
  string,
  (data: EmailTemplateData) => { subject: string; html: string }
> = {
  payment_failed_1: paymentFailed1,
  payment_failed_2: paymentFailed2,
  payment_failed_3: paymentFailed3,
  payment_recovered: paymentRecovered,
  subscription_canceled: subscriptionCanceled,
};
