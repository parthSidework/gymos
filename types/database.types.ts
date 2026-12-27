export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_conversation_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          gym_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          gym_id: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversation_messages_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_conversation_gym_fk"
            columns: ["conversation_id", "gym_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id", "gym_id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          gym_id: string
          id: string
          last_message_at: string
          summary: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gym_id: string
          id?: string
          last_message_at?: string
          summary?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          gym_id?: string
          id?: string
          last_message_at?: string
          summary?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_gym_daily_windows: {
        Row: {
          gym_id: string
          request_count: number
          updated_at: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          gym_id: string
          request_count?: number
          updated_at?: string
          window_start: string
        }
        Update: {
          gym_id?: string
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_gym_daily_windows_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_request_windows: {
        Row: {
          gym_id: string
          request_count: number
          updated_at: string
          user_id: string
          window_start: string
          window_type: string
        }
        ComputedFields: never
        Insert: {
          gym_id: string
          request_count?: number
          updated_at?: string
          user_id: string
          window_start: string
          window_type: string
        }
        Update: {
          gym_id?: string
          request_count?: number
          updated_at?: string
          user_id?: string
          window_start?: string
          window_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_request_windows_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          created_at: string
          error_code: string | null
          estimated_cost_usd: number
          feature: string
          gym_id: string
          id: string
          input_tokens: number
          latency_ms: number | null
          model: string
          output_tokens: number
          provider: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          estimated_cost_usd?: number
          feature: string
          gym_id: string
          id?: string
          input_tokens?: number
          latency_ms?: number | null
          model: string
          output_tokens?: number
          provider?: string
          status: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          estimated_cost_usd?: number
          feature?: string
          gym_id?: string
          id?: string
          input_tokens?: number
          latency_ms?: number | null
          model?: string
          output_tokens?: number
          provider?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          check_in_at: string
          check_out_at: string | null
          checked_in_by: string | null
          checked_out_by: string | null
          created_at: string
          gym_id: string
          id: string
          member_id: string
          notes: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          check_in_at?: string
          check_out_at?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          created_at?: string
          gym_id: string
          id?: string
          member_id: string
          notes?: string | null
          source?: string
        }
        Update: {
          check_in_at?: string
          check_out_at?: string | null
          checked_in_by?: string | null
          checked_out_by?: string | null
          created_at?: string
          gym_id?: string
          id?: string
          member_id?: string
          notes?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_gym_member_fk"
            columns: ["gym_id", "member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          expense_date: string
          gym_id: string
          id: string
          is_recurring: boolean
          payment_method: string
          recurrence_interval: string | null
          title: string
          updated_at: string
          vendor_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          gym_id: string
          id?: string
          is_recurring?: boolean
          payment_method?: string
          recurrence_interval?: string | null
          title: string
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          gym_id?: string
          id?: string
          is_recurring?: boolean
          payment_method?: string
          recurrence_interval?: string | null
          title?: string
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_employee_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          gym_id: string
          id: string
          invited_by: string
          role: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          gym_id: string
          id?: string
          invited_by: string
          role: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          gym_id?: string
          id?: string
          invited_by?: string
          role?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_employee_invitations_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_notification_settings: {
        Row: {
          created_at: string
          email_enabled: boolean
          expired_membership_enabled: boolean
          expiry_reminder_days: number[]
          expiry_reminders_enabled: boolean
          gym_id: string
          id: string
          payment_reminders_enabled: boolean
          reminder_time: string
          timezone: string
          updated_at: string
          whatsapp_enabled: boolean
          whatsapp_expired_template: string | null
          whatsapp_expiry_template: string | null
          whatsapp_payment_template: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_enabled?: boolean
          expired_membership_enabled?: boolean
          expiry_reminder_days?: number[]
          expiry_reminders_enabled?: boolean
          gym_id: string
          id?: string
          payment_reminders_enabled?: boolean
          reminder_time?: string
          timezone?: string
          updated_at?: string
          whatsapp_enabled?: boolean
          whatsapp_expired_template?: string | null
          whatsapp_expiry_template?: string | null
          whatsapp_payment_template?: string | null
        }
        Update: {
          created_at?: string
          email_enabled?: boolean
          expired_membership_enabled?: boolean
          expiry_reminder_days?: number[]
          expiry_reminders_enabled?: boolean
          gym_id?: string
          id?: string
          payment_reminders_enabled?: boolean
          reminder_time?: string
          timezone?: string
          updated_at?: string
          whatsapp_enabled?: boolean
          whatsapp_expired_template?: string | null
          whatsapp_expiry_template?: string | null
          whatsapp_payment_template?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_notification_settings_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: true
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_subscriptions: {
        Row: {
          billing_interval: string
          cancel_at_period_end: boolean
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          ended_at: string | null
          grace_period_ends_at: string | null
          gym_id: string
          id: string
          metadata: NonNullable<Json>
          plan_id: string
          razorpay_subscription_id: string | null
          started_at: string | null
          status: string
          trial_ends_at: string | null
          trial_starts_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          grace_period_ends_at?: string | null
          gym_id: string
          id?: string
          metadata?: NonNullable<Json>
          plan_id: string
          razorpay_subscription_id?: string | null
          started_at?: string | null
          status?: string
          trial_ends_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string
        }
        Update: {
          billing_interval?: string
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          grace_period_ends_at?: string | null
          gym_id?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_id?: string
          razorpay_subscription_id?: string | null
          started_at?: string | null
          status?: string
          trial_ends_at?: string | null
          trial_starts_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_users: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_users_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_whatsapp_accounts: {
        Row: {
          created_at: string
          display_phone_number: string | null
          gym_id: string
          id: string
          is_active: boolean
          meta_business_account_id: string | null
          phone_number_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_phone_number?: string | null
          gym_id: string
          id?: string
          is_active?: boolean
          meta_business_account_id?: string | null
          phone_number_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_phone_number?: string | null
          gym_id?: string
          id?: string
          is_active?: boolean
          meta_business_account_id?: string | null
          phone_number_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_whatsapp_accounts_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: true
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          address: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      lead_activities: {
        Row: {
          activity_at: string
          activity_type: string
          created_at: string
          created_by: string | null
          description: string | null
          gym_id: string
          id: string
          lead_id: string
          outcome: string | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          activity_at?: string
          activity_type: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          gym_id: string
          id?: string
          lead_id: string
          outcome?: string | null
          subject?: string | null
        }
        Update: {
          activity_at?: string
          activity_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          gym_id?: string
          id?: string
          lead_id?: string
          outcome?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_activity_lead_fk"
            columns: ["gym_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to: string | null
          converted_at: string | null
          converted_member_id: string | null
          created_at: string
          created_by: string | null
          email: string | null
          full_name: string
          gym_id: string
          id: string
          interested_plan: string | null
          last_contacted_at: string | null
          lost_reason: string | null
          next_follow_up_at: string | null
          notes: string | null
          phone: string
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          converted_at?: string | null
          converted_member_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name: string
          gym_id: string
          id?: string
          interested_plan?: string | null
          last_contacted_at?: string | null
          lost_reason?: string | null
          next_follow_up_at?: string | null
          notes?: string | null
          phone: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          converted_at?: string | null
          converted_member_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name?: string
          gym_id?: string
          id?: string
          interested_plan?: string | null
          last_contacted_at?: string | null
          lost_reason?: string | null
          next_follow_up_at?: string | null
          notes?: string | null
          phone?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_converted_member_fk"
            columns: ["gym_id", "converted_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
          {
            foreignKeyName: "leads_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      member_memberships: {
        Row: {
          created_at: string
          duration_days_snapshot: number
          end_date: string
          gym_id: string
          id: string
          member_id: string
          plan_id: string | null
          plan_name_snapshot: string
          price_snapshot: number
          start_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_days_snapshot: number
          end_date: string
          gym_id: string
          id?: string
          member_id: string
          plan_id?: string | null
          plan_name_snapshot: string
          price_snapshot?: number
          start_date: string
          status?: string
        }
        Update: {
          created_at?: string
          duration_days_snapshot?: number
          end_date?: string
          gym_id?: string
          id?: string
          member_id?: string
          plan_id?: string | null
          plan_name_snapshot?: string
          price_snapshot?: number
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_memberships_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_memberships_gym_member_fk"
            columns: ["gym_id", "member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
          {
            foreignKeyName: "member_memberships_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      member_qr_tokens: {
        Row: {
          created_at: string
          expires_at: string
          gym_id: string
          id: string
          is_active: boolean
          member_id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          gym_id: string
          id?: string
          is_active?: boolean
          member_id: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          gym_id?: string
          id?: string
          is_active?: boolean
          member_id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_qr_tokens_gym_member_fk"
            columns: ["gym_id", "member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      members: {
        Row: {
          address: string | null
          archived_at: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact: string | null
          full_name: string
          gender: string | null
          gym_id: string
          id: string
          is_archived: boolean
          membership_end: string | null
          membership_plan: string
          membership_start: string
          notes: string | null
          phone: string
          plan_id: string | null
          status: string
          updated_at: string | null
          whatsapp_consent_source: string | null
          whatsapp_opt_in: boolean
          whatsapp_opt_in_at: string | null
          whatsapp_opt_out_at: string | null
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name: string
          gender?: string | null
          gym_id: string
          id?: string
          is_archived?: boolean
          membership_end?: string | null
          membership_plan?: string
          membership_start?: string
          notes?: string | null
          phone: string
          plan_id?: string | null
          status?: string
          updated_at?: string | null
          whatsapp_consent_source?: string | null
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
          whatsapp_opt_out_at?: string | null
          whatsapp_phone?: string | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name?: string
          gender?: string | null
          gym_id?: string
          id?: string
          is_archived?: boolean
          membership_end?: string | null
          membership_plan?: string
          membership_start?: string
          notes?: string | null
          phone?: string
          plan_id?: string | null
          status?: string
          updated_at?: string | null
          whatsapp_consent_source?: string | null
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
          whatsapp_opt_out_at?: string | null
          whatsapp_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          created_at: string
          description: string | null
          duration_days: number
          gym_id: string
          id: string
          is_active: boolean
          name: string
          price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_days: number
          gym_id: string
          id?: string
          is_active?: boolean
          name: string
          price: number
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_days?: number
          gym_id?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "membership_plans_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_reminders: {
        Row: {
          attempt_count: number
          channel: string
          created_at: string
          error_message: string | null
          gym_id: string
          id: string
          idempotency_key: string
          last_attempt_at: string | null
          max_attempts: number
          member_id: string
          membership_id: string
          reminder_type: string
          scheduled_for: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          channel?: string
          created_at?: string
          error_message?: string | null
          gym_id: string
          id?: string
          idempotency_key: string
          last_attempt_at?: string | null
          max_attempts?: number
          member_id: string
          membership_id: string
          reminder_type: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          channel?: string
          created_at?: string
          error_message?: string | null
          gym_id?: string
          id?: string
          idempotency_key?: string
          last_attempt_at?: string | null
          max_attempts?: number
          member_id?: string
          membership_id?: string
          reminder_type?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_reminder_membership_fk"
            columns: ["gym_id", "member_id", "membership_id"]
            isOneToOne: false
            referencedRelation: "member_memberships"
            referencedColumns: ["gym_id", "member_id", "id"]
          },
          {
            foreignKeyName: "membership_reminders_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_logs: {
        Row: {
          attempt_count: number
          channel: string
          created_at: string
          delivered_at: string | null
          error_message: string | null
          gym_id: string
          id: string
          member_id: string | null
          message_content: string | null
          provider: string | null
          provider_message_id: string | null
          recipient: string
          reminder_type: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          channel: string
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          gym_id: string
          id?: string
          member_id?: string | null
          message_content?: string | null
          provider?: string | null
          provider_message_id?: string | null
          recipient: string
          reminder_type: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempt_count?: number
          channel?: string
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          gym_id?: string
          id?: string
          member_id?: string | null
          message_content?: string | null
          provider?: string | null
          provider_message_id?: string | null
          recipient?: string
          reminder_type?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_logs_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipt_sequences: {
        Row: {
          financial_year: string
          gym_id: string
          last_number: number
        }
        ComputedFields: never
        Insert: {
          financial_year: string
          gym_id: string
          last_number?: number
        }
        Update: {
          financial_year?: string
          gym_id?: string
          last_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipt_sequences_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_reminders: {
        Row: {
          amount_due: number
          attempt_count: number
          channel: string
          created_at: string
          due_date: string
          error_message: string | null
          gym_id: string
          id: string
          idempotency_key: string
          last_attempt_at: string | null
          max_attempts: number
          member_id: string
          membership_id: string
          reminder_type: string
          scheduled_for: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_due: number
          attempt_count?: number
          channel?: string
          created_at?: string
          due_date: string
          error_message?: string | null
          gym_id: string
          id?: string
          idempotency_key: string
          last_attempt_at?: string | null
          max_attempts?: number
          member_id: string
          membership_id: string
          reminder_type?: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_due?: number
          attempt_count?: number
          channel?: string
          created_at?: string
          due_date?: string
          error_message?: string | null
          gym_id?: string
          id?: string
          idempotency_key?: string
          last_attempt_at?: string | null
          max_attempts?: number
          member_id?: string
          membership_id?: string
          reminder_type?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_reminder_membership_fk"
            columns: ["gym_id", "member_id", "membership_id"]
            isOneToOne: false
            referencedRelation: "member_memberships"
            referencedColumns: ["gym_id", "member_id", "id"]
          },
          {
            foreignKeyName: "payment_reminders_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          gym_id: string
          id: string
          member_id: string
          membership_id: string | null
          notes: string | null
          payment_date: string
          payment_method: string
          payment_status: string
          receipt_number: string | null
          transaction_reference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          gym_id: string
          id?: string
          member_id: string
          membership_id?: string | null
          notes?: string | null
          payment_date?: string
          payment_method: string
          payment_status?: string
          receipt_number?: string | null
          transaction_reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          membership_id?: string | null
          notes?: string | null
          payment_date?: string
          payment_method?: string
          payment_status?: string
          receipt_number?: string | null
          transaction_reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_gym_member_fk"
            columns: ["gym_id", "member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
          {
            foreignKeyName: "payments_gym_member_membership_fk"
            columns: ["gym_id", "member_id", "membership_id"]
            isOneToOne: false
            referencedRelation: "member_memberships"
            referencedColumns: ["gym_id", "member_id", "id"]
          },
          {
            foreignKeyName: "payments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "member_memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_billing_settings: {
        Row: {
          billing_enabled: boolean
          currency: string
          effective_from: string
          singleton_id: number
          tax_enabled: boolean
          tax_name: string
          tax_rate_bps: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_enabled?: boolean
          currency?: string
          effective_from?: string
          singleton_id?: number
          tax_enabled?: boolean
          tax_name?: string
          tax_rate_bps?: number
          updated_at?: string
        }
        Update: {
          billing_enabled?: boolean
          currency?: string
          effective_from?: string
          singleton_id?: number
          tax_enabled?: boolean
          tax_name?: string
          tax_rate_bps?: number
          updated_at?: string
        }
        Relationships: []
      }
      saas_invoices: {
        Row: {
          billing_period_end: string | null
          billing_period_start: string | null
          created_at: string
          currency: string
          due_at: string | null
          gym_id: string
          id: string
          invoice_number: string
          invoice_pdf_url: string | null
          issued_at: string | null
          metadata: NonNullable<Json>
          paid_at: string | null
          razorpay_invoice_id: string | null
          razorpay_payment_id: string | null
          status: string
          subscription_id: string | null
          subtotal_paise: number
          tax_paise: number
          total_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_period_end?: string | null
          billing_period_start?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          gym_id: string
          id?: string
          invoice_number: string
          invoice_pdf_url?: string | null
          issued_at?: string | null
          metadata?: NonNullable<Json>
          paid_at?: string | null
          razorpay_invoice_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          subscription_id?: string | null
          subtotal_paise?: number
          tax_paise?: number
          total_paise?: number
          updated_at?: string
        }
        Update: {
          billing_period_end?: string | null
          billing_period_start?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          gym_id?: string
          id?: string
          invoice_number?: string
          invoice_pdf_url?: string | null
          issued_at?: string | null
          metadata?: NonNullable<Json>
          paid_at?: string | null
          razorpay_invoice_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          subscription_id?: string | null
          subtotal_paise?: number
          tax_paise?: number
          total_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_invoices_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "gym_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_payment_transactions: {
        Row: {
          amount_paise: number
          created_at: string
          currency: string
          failure_code: string | null
          failure_description: string | null
          gym_id: string
          id: string
          invoice_id: string | null
          metadata: NonNullable<Json>
          paid_at: string | null
          payment_method: string | null
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_subscription_id: string | null
          refunded_at: string | null
          status: string
          subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          currency?: string
          failure_code?: string | null
          failure_description?: string | null
          gym_id: string
          id?: string
          invoice_id?: string | null
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_method?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          refunded_at?: string | null
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          currency?: string
          failure_code?: string | null
          failure_description?: string | null
          gym_id?: string
          id?: string
          invoice_id?: string | null
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_method?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          refunded_at?: string | null
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_payment_transactions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_payment_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "saas_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_payment_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "gym_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_plans: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          display_order: number
          features: NonNullable<Json>
          id: string
          is_active: boolean
          limits: NonNullable<Json>
          monthly_price_paise: number | null
          name: string
          razorpay_monthly_plan_id: string | null
          razorpay_yearly_plan_id: string | null
          slug: string
          trial_days: number
          updated_at: string
          yearly_price_paise: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          display_order?: number
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          limits?: NonNullable<Json>
          monthly_price_paise?: number | null
          name: string
          razorpay_monthly_plan_id?: string | null
          razorpay_yearly_plan_id?: string | null
          slug: string
          trial_days?: number
          updated_at?: string
          yearly_price_paise?: number | null
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          display_order?: number
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          limits?: NonNullable<Json>
          monthly_price_paise?: number | null
          name?: string
          razorpay_monthly_plan_id?: string | null
          razorpay_yearly_plan_id?: string | null
          slug?: string
          trial_days?: number
          updated_at?: string
          yearly_price_paise?: number | null
        }
        Relationships: []
      }
      saas_subscription_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          description: string | null
          event_type: string
          gym_id: string
          id: string
          metadata: NonNullable<Json>
          new_plan_id: string | null
          new_status: string | null
          previous_plan_id: string | null
          previous_status: string | null
          source: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          description?: string | null
          event_type: string
          gym_id: string
          id?: string
          metadata?: NonNullable<Json>
          new_plan_id?: string | null
          new_status?: string | null
          previous_plan_id?: string | null
          previous_status?: string | null
          source?: string
          subscription_id?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          description?: string | null
          event_type?: string
          gym_id?: string
          id?: string
          metadata?: NonNullable<Json>
          new_plan_id?: string | null
          new_status?: string | null
          previous_plan_id?: string | null
          previous_status?: string | null
          source?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saas_subscription_events_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_subscription_events_new_plan_id_fkey"
            columns: ["new_plan_id"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_subscription_events_previous_plan_id_fkey"
            columns: ["previous_plan_id"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_subscription_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "gym_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_webhook_events: {
        Row: {
          claim_token: string | null
          created_at: string
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          lease_expires_at: string | null
          next_retry_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_attempts: number
          processing_status: string
          provider: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_subscription_id: string | null
          received_at: string
          retryable: boolean
          signature_verified: boolean
        }
        ComputedFields: never
        Insert: {
          claim_token?: string | null
          created_at?: string
          event_id: string
          event_type: string
          id?: string
          last_error?: string | null
          lease_expires_at?: string | null
          next_retry_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_attempts?: number
          processing_status?: string
          provider?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          received_at?: string
          retryable?: boolean
          signature_verified?: boolean
        }
        Update: {
          claim_token?: string | null
          created_at?: string
          event_id?: string
          event_type?: string
          id?: string
          last_error?: string | null
          lease_expires_at?: string | null
          next_retry_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_attempts?: number
          processing_status?: string
          provider?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          received_at?: string
          retryable?: boolean
          signature_verified?: boolean
        }
        Relationships: []
      }
      trainer_compensation: {
        Row: {
          base_amount: number
          commission_rate: number
          compensation_type: string
          created_at: string
          created_by: string | null
          currency: string
          effective_from: string
          effective_to: string | null
          gym_id: string
          id: string
          notes: string | null
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_amount?: number
          commission_rate?: number
          compensation_type: string
          created_at?: string
          created_by?: string | null
          currency?: string
          effective_from?: string
          effective_to?: string | null
          gym_id: string
          id?: string
          notes?: string | null
          trainer_id: string
          updated_at?: string
        }
        Update: {
          base_amount?: number
          commission_rate?: number
          compensation_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          effective_from?: string
          effective_to?: string | null
          gym_id?: string
          id?: string
          notes?: string | null
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainer_compensation_trainer_fk"
            columns: ["gym_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      trainer_member_assignments: {
        Row: {
          assigned_by: string | null
          created_at: string
          end_date: string | null
          gym_id: string
          id: string
          member_id: string
          notes: string | null
          start_date: string
          status: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          end_date?: string | null
          gym_id: string
          id?: string
          member_id: string
          notes?: string | null
          start_date?: string
          status?: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          end_date?: string | null
          gym_id?: string
          id?: string
          member_id?: string
          notes?: string | null
          start_date?: string
          status?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_member_fk"
            columns: ["gym_id", "member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["gym_id", "id"]
          },
          {
            foreignKeyName: "assignment_trainer_fk"
            columns: ["gym_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      trainer_schedules: {
        Row: {
          created_at: string
          created_by: string | null
          day_of_week: number
          effective_from: string
          effective_until: string | null
          end_time: string
          gym_id: string
          id: string
          location: string | null
          notes: string | null
          session_type: string
          start_time: string
          status: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day_of_week: number
          effective_from?: string
          effective_until?: string | null
          end_time: string
          gym_id: string
          id?: string
          location?: string | null
          notes?: string | null
          session_type?: string
          start_time: string
          status?: string
          trainer_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_of_week?: number
          effective_from?: string
          effective_until?: string | null
          end_time?: string
          gym_id?: string
          id?: string
          location?: string | null
          notes?: string | null
          session_type?: string
          start_time?: string
          status?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainer_schedule_trainer_fk"
            columns: ["gym_id", "trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["gym_id", "id"]
          },
        ]
      }
      trainers: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          employment_type: string
          full_name: string
          gym_id: string
          id: string
          joining_date: string
          notes: string | null
          phone: string
          photo_path: string | null
          specialization: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          employment_type?: string
          full_name: string
          gym_id: string
          id?: string
          joining_date?: string
          notes?: string | null
          phone: string
          photo_path?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          employment_type?: string
          full_name?: string
          gym_id?: string
          id?: string
          joining_date?: string
          notes?: string | null
          phone?: string
          photo_path?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainers_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      v_gym_id: {
        Row: {
          gym_id: string | null
        }
        ComputedFields: never
        Insert: {
          gym_id?: string | null
        }
        Update: {
          gym_id?: string | null
        }
        Relationships: []
      }
      whatsapp_inbound_messages: {
        Row: {
          gym_id: string | null
          id: string
          last_error: string | null
          member_id: string | null
          message_timestamp: string | null
          message_type: string
          meta_message_id: string
          phone_number_id: string
          processed_at: string | null
          processing_status: string
          received_at: string
          sender_phone: string
        }
        ComputedFields: never
        Insert: {
          gym_id?: string | null
          id?: string
          last_error?: string | null
          member_id?: string | null
          message_timestamp?: string | null
          message_type: string
          meta_message_id: string
          phone_number_id: string
          processed_at?: string | null
          processing_status?: string
          received_at?: string
          sender_phone: string
        }
        Update: {
          gym_id?: string | null
          id?: string
          last_error?: string | null
          member_id?: string | null
          message_timestamp?: string | null
          message_type?: string
          meta_message_id?: string
          phone_number_id?: string
          processed_at?: string | null
          processing_status?: string
          received_at?: string
          sender_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_inbound_messages_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_inbound_messages_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_events: {
        Row: {
          claim_token: string | null
          created_at: string
          delivery_hash: string
          id: string
          last_error: string | null
          lease_expires_at: string | null
          meta_account_id: string | null
          next_retry_at: string | null
          payload: NonNullable<Json>
          phone_number_id: string | null
          processed_at: string | null
          processing_attempts: number
          processing_status: string
          received_at: string
          signature_verified: boolean
        }
        ComputedFields: never
        Insert: {
          claim_token?: string | null
          created_at?: string
          delivery_hash: string
          id?: string
          last_error?: string | null
          lease_expires_at?: string | null
          meta_account_id?: string | null
          next_retry_at?: string | null
          payload: NonNullable<Json>
          phone_number_id?: string | null
          processed_at?: string | null
          processing_attempts?: number
          processing_status?: string
          received_at?: string
          signature_verified?: boolean
        }
        Update: {
          claim_token?: string | null
          created_at?: string
          delivery_hash?: string
          id?: string
          last_error?: string | null
          lease_expires_at?: string | null
          meta_account_id?: string | null
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          phone_number_id?: string | null
          processed_at?: string | null
          processing_attempts?: number
          processing_status?: string
          received_at?: string
          signature_verified?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_gym_employee_invitation: {
        Args: { p_token_hash: string; p_user_id: string }
        Returns: Json
      }
      assert_gymos_feature_access: {
        Args: { p_feature: string; p_gym_id: string }
        Returns: undefined
      }
      check_ai_request_limit: {
        Args: { p_gym_id: string; p_user_id: string }
        Returns: boolean
      }
      check_in_member_with_qr: {
        Args: { p_token: string }
        Returns: {
          attendance_id: string
          check_in_at: string
          member_id: string
          member_name: string
        }[]
      }
      claim_razorpay_subscription_creation: {
        Args: { p_attempt_id: string; p_transaction_id: string }
        Returns: Json
      }
      claim_saas_webhook_event: {
        Args: { p_event_id: string }
        Returns: {
          claim_token: string
          event_id: string
          event_type: string
          payload: Json
          processing_attempts: number
          razorpay_order_id: string
          razorpay_payment_id: string
          razorpay_subscription_id: string
        }[]
      }
      claim_whatsapp_webhook_event: {
        Args: { p_event_id: string }
        Returns: {
          claim_token: string
          event_id: string
          payload: Json
          phone_number_id: string
          processing_attempts: number
        }[]
      }
      complete_saas_webhook_event: {
        Args: { p_claim_token: string; p_event_id: string }
        Returns: boolean
      }
      complete_whatsapp_webhook_event: {
        Args: { p_claim_token: string; p_event_id: string }
        Returns: boolean
      }
      convert_lead_to_member: {
        Args: {
          p_lead_id: string
          p_membership_start: string
          p_plan_id: string
        }
        Returns: string
      }
      create_gym_for_current_user: {
        Args: { p_gym_name: string }
        Returns: string
      }
      fail_exhausted_whatsapp_webhook_events: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fail_saas_webhook_event: {
        Args: {
          p_claim_token: string
          p_error: string
          p_event_id: string
          p_retryable: boolean
        }
        Returns: boolean
      }
      fail_whatsapp_webhook_event: {
        Args: {
          p_claim_token: string
          p_error: string
          p_event_id: string
          p_retryable?: boolean
        }
        Returns: boolean
      }
      generate_member_qr_token: {
        Args: { p_member_id: string }
        Returns: string
      }
      generate_saas_invoice_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_member_status_counts: {
        Args: { p_gym_id: string }
        Returns: {
          status: string
          total: number
        }[]
      }
      get_monthly_gym_revenue: {
        Args: { p_end_date: string; p_gym_id: string; p_start_date: string }
        Returns: {
          month_start: string
          total_revenue: number
        }[]
      }
      initialize_gymos_purchase: {
        Args: {
          p_actor_user_id: string
          p_billing_interval: string
          p_gym_id: string
          p_plan_id: string
        }
        Returns: Json
      }
      initialize_gymos_renewal: {
        Args: {
          p_period_end: string
          p_period_start: string
          p_razorpay_subscription_id: string
        }
        Returns: Json
      }
      initialize_gymos_trial: {
        Args: { p_actor_user_id: string; p_gym_id: string }
        Returns: string
      }
      process_gymos_subscription_expiry: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      register_member_with_membership: {
        Args: {
          p_address: string
          p_date_of_birth: string
          p_email: string
          p_emergency_contact: string
          p_full_name: string
          p_gender: string
          p_membership_start: string
          p_notes: string
          p_phone: string
          p_plan_id: string
        }
        Returns: string
      }
      renew_member_membership: {
        Args: { p_member_id: string; p_plan_id: string; p_start_date: string }
        Returns: string
      }
      save_razorpay_subscription_creation: {
        Args: {
          p_attempt_id: string
          p_razorpay_subscription_id: string
          p_transaction_id: string
        }
        Returns: Json
      }
      settle_gymos_subscription_payment: {
        Args: {
          p_amount_paise: number
          p_amount_refunded: number
          p_captured: boolean
          p_currency: string
          p_payment_method: string
          p_payment_status: string
          p_period_end: string
          p_period_start: string
          p_razorpay_payment_id: string
          p_razorpay_subscription_id: string
          p_transaction_id: string
        }
        Returns: Json
      }
      settle_gymos_subscription_renewal: {
        Args: {
          p_amount_paise: number
          p_amount_refunded: number
          p_captured: boolean
          p_currency: string
          p_payment_method: string
          p_payment_status: string
          p_period_end: string
          p_period_start: string
          p_razorpay_payment_id: string
          p_razorpay_subscription_id: string
          p_transaction_id: string
        }
        Returns: Json
      }
      update_expired_memberships: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
