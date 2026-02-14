export type Database = {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string;
          email: string;
          stripe_customer_id: string | null;
          subscription_status: "active" | "past_due" | "canceled" | "trialing" | "unpaid" | null;
          subscription_id: string | null;
          current_period_end: string | null;
          mrr_cents: number;
          risk_status: "healthy" | "at_risk" | "recovered" | "lost" | "churned" | "pending";
          issue_type: string | null;
          trial_ends_at: string | null;
          has_payment_method: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          stripe_customer_id?: string | null;
          subscription_status?: "active" | "past_due" | "canceled" | "trialing" | "unpaid" | null;
          subscription_id?: string | null;
          current_period_end?: string | null;
          mrr_cents?: number;
          risk_status?: "healthy" | "at_risk" | "recovered" | "lost" | "churned" | "pending";
          issue_type?: string | null;
          trial_ends_at?: string | null;
          has_payment_method?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          stripe_customer_id?: string | null;
          subscription_status?: "active" | "past_due" | "canceled" | "trialing" | "unpaid" | null;
          subscription_id?: string | null;
          current_period_end?: string | null;
          mrr_cents?: number;
          risk_status?: "healthy" | "at_risk" | "recovered" | "lost" | "churned" | "pending";
          issue_type?: string | null;
          trial_ends_at?: string | null;
          has_payment_method?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_events: {
        Row: {
          id: string;
          stripe_event_id: string;
          event_type: string;
          customer_id: string | null;
          amount: number | null;
          currency: string | null;
          status: "succeeded" | "failed" | "pending";
          metadata: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          stripe_event_id: string;
          event_type: string;
          customer_id?: string | null;
          amount?: number | null;
          currency?: string | null;
          status: "succeeded" | "failed" | "pending";
          metadata?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          stripe_event_id?: string;
          event_type?: string;
          customer_id?: string | null;
          amount?: number | null;
          currency?: string | null;
          status?: "succeeded" | "failed" | "pending";
          metadata?: Record<string, unknown> | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_events_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      email_queue: {
        Row: {
          id: string;
          customer_id: string;
          email_type: string;
          to_email: string;
          subject: string;
          body: string;
          status: "pending" | "sent" | "failed";
          scheduled_for: string;
          sent_at: string | null;
          attempts: number;
          max_attempts: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          email_type: string;
          to_email: string;
          subject: string;
          body: string;
          status?: "pending" | "sent" | "failed";
          scheduled_for: string;
          sent_at?: string | null;
          attempts?: number;
          max_attempts?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          email_type?: string;
          to_email?: string;
          subject?: string;
          body?: string;
          status?: "pending" | "sent" | "failed";
          scheduled_for?: string;
          sent_at?: string | null;
          attempts?: number;
          max_attempts?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "email_queue_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_retries: {
        Row: {
          id: string;
          customer_id: string;
          stripe_invoice_id: string;
          status: "pending" | "retrying" | "succeeded" | "exhausted";
          attempts: number;
          max_attempts: number;
          next_retry_at: string | null;
          last_error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          stripe_invoice_id: string;
          status?: "pending" | "retrying" | "succeeded" | "exhausted";
          attempts?: number;
          max_attempts?: number;
          next_retry_at?: string | null;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          stripe_invoice_id?: string;
          status?: "pending" | "retrying" | "succeeded" | "exhausted";
          attempts?: number;
          max_attempts?: number;
          next_retry_at?: string | null;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_retries_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type CustomerInsert = Database["public"]["Tables"]["customers"]["Insert"];
export type CustomerUpdate = Database["public"]["Tables"]["customers"]["Update"];
export type RiskStatus = Customer["risk_status"];

export type PaymentEvent = Database["public"]["Tables"]["payment_events"]["Row"];
export type PaymentEventInsert = Database["public"]["Tables"]["payment_events"]["Insert"];

export type EmailQueueItem = Database["public"]["Tables"]["email_queue"]["Row"];
export type EmailQueueInsert = Database["public"]["Tables"]["email_queue"]["Insert"];

export type PaymentRetry = Database["public"]["Tables"]["payment_retries"]["Row"];
export type PaymentRetryInsert = Database["public"]["Tables"]["payment_retries"]["Insert"];
