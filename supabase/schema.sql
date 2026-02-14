-- PayGuard Database Schema v2
-- Run this in your Supabase SQL Editor to set up the tables

-- Customers table (v2: added mrr_cents, risk_status, issue_type, trial_ends_at, has_payment_method)
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT UNIQUE,
  subscription_status TEXT CHECK (subscription_status IN ('active', 'past_due', 'canceled', 'trialing', 'unpaid')),
  subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  mrr_cents INTEGER DEFAULT 0,
  risk_status TEXT DEFAULT 'healthy' CHECK (risk_status IN ('healthy', 'at_risk', 'recovered', 'lost', 'churned', 'pending')),
  issue_type TEXT,
  trial_ends_at TIMESTAMPTZ,
  has_payment_method BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  customer_id UUID REFERENCES customers(id),
  amount INTEGER,
  currency TEXT DEFAULT 'usd',
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed', 'pending')),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  email_type TEXT NOT NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_retries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  stripe_invoice_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'retrying', 'succeeded', 'exhausted')),
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 4,
  next_retry_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_stripe_id ON customers(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_customers_risk_status ON customers(risk_status);
CREATE INDEX IF NOT EXISTS idx_payment_events_customer ON payment_events(customer_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_stripe_event ON payment_events(stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON email_queue(status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_payment_retries_status ON payment_retries(status, next_retry_at);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER payment_retries_updated_at
  BEFORE UPDATE ON payment_retries FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_retries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access" ON customers FOR ALL USING (true);
CREATE POLICY "Service role full access" ON payment_events FOR ALL USING (true);
CREATE POLICY "Service role full access" ON email_queue FOR ALL USING (true);
CREATE POLICY "Service role full access" ON payment_retries FOR ALL USING (true);

-- Migration from v1 (run if tables already exist):
-- ALTER TABLE customers ADD COLUMN IF NOT EXISTS mrr_cents INTEGER DEFAULT 0;
-- ALTER TABLE customers ADD COLUMN IF NOT EXISTS risk_status TEXT DEFAULT 'healthy';
-- ALTER TABLE customers ADD COLUMN IF NOT EXISTS issue_type TEXT;
-- ALTER TABLE customers ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
-- ALTER TABLE customers ADD COLUMN IF NOT EXISTS has_payment_method BOOLEAN DEFAULT false;
