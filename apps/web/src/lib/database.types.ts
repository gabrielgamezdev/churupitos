export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      accounts: {
        Row: {
          archived_at: string | null;
          capture_hints: string[];
          created_at: string;
          created_by: string | null;
          currency: string;
          id: string;
          name: string;
          position: number;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          capture_hints?: string[];
          created_at?: string;
          created_by?: string | null;
          currency: string;
          id?: string;
          name: string;
          position?: number;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          capture_hints?: string[];
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          id?: string;
          name?: string;
          position?: number;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "accounts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "accounts_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      backup_log: {
        Row: {
          row_counts: NonNullable<Json>;
          taken_at: string;
        };
        ComputedFields: never;
        Insert: {
          row_counts: NonNullable<Json>;
          taken_at: string;
        };
        Update: {
          row_counts?: NonNullable<Json>;
          taken_at?: string;
        };
        Relationships: [];
      };
      budget_lines: {
        Row: {
          action_note: string;
          created_at: string;
          created_by: string | null;
          envelope_id: string;
          funding_note: string;
          id: string;
          month_start: string;
          planned_usd_cents: number;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          action_note?: string;
          created_at?: string;
          created_by?: string | null;
          envelope_id: string;
          funding_note?: string;
          id?: string;
          month_start: string;
          planned_usd_cents: number;
          updated_by?: string | null;
        };
        Update: {
          action_note?: string;
          created_at?: string;
          created_by?: string | null;
          envelope_id?: string;
          funding_note?: string;
          id?: string;
          month_start?: string;
          planned_usd_cents?: number;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "budget_lines_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "budget_lines_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "budget_lines_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      cutover: {
        Row: {
          created_at: string;
          cut_on: string;
          singleton: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          cut_on: string;
          singleton?: boolean;
        };
        Update: {
          created_at?: string;
          cut_on?: string;
          singleton?: boolean;
        };
        Relationships: [];
      };
      debt_parts: {
        Row: {
          covers_cents: number;
          created_at: string;
          debt_id: string;
          operation_id: string;
        };
        ComputedFields: never;
        Insert: {
          covers_cents: number;
          created_at?: string;
          debt_id: string;
          operation_id: string;
        };
        Update: {
          covers_cents?: number;
          created_at?: string;
          debt_id?: string;
          operation_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "debt_parts_debt_id_fkey";
            columns: ["debt_id"];
            isOneToOne: false;
            referencedRelation: "debt_payments";
            referencedColumns: ["debt_id"];
          },
          {
            foreignKeyName: "debt_parts_debt_id_fkey";
            columns: ["debt_id"];
            isOneToOne: false;
            referencedRelation: "debts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "debt_parts_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: true;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "debt_parts_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: true;
            referencedRelation: "income_receipts";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "debt_parts_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: true;
            referencedRelation: "operations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "debt_parts_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: true;
            referencedRelation: "service_summary";
            referencedColumns: ["last_operation_id"];
          },
        ];
      };
      debts: {
        Row: {
          amount_cents: number;
          created_at: string;
          created_by: string | null;
          currency: string;
          description: string;
          direction: string;
          due_on: string | null;
          group_id: string | null;
          id: string;
          is_paid: boolean | null;
          paid_on: string | null;
          paid_operation_id: string | null;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          description: string;
          direction: string;
          due_on?: string | null;
          group_id?: string | null;
          id?: string;
          is_paid?: never;
          paid_on?: string | null;
          paid_operation_id?: string | null;
          position?: number;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string;
          direction?: string;
          due_on?: string | null;
          group_id?: string | null;
          id?: string;
          is_paid?: never;
          paid_on?: string | null;
          paid_operation_id?: string | null;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "debts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "debts_paid_operation_id_fkey";
            columns: ["paid_operation_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "debts_paid_operation_id_fkey";
            columns: ["paid_operation_id"];
            isOneToOne: false;
            referencedRelation: "income_receipts";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "debts_paid_operation_id_fkey";
            columns: ["paid_operation_id"];
            isOneToOne: false;
            referencedRelation: "operations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "debts_paid_operation_id_fkey";
            columns: ["paid_operation_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["last_operation_id"];
          },
        ];
      };
      entries: {
        Row: {
          account_id: string;
          amount_cents: number;
          description: string;
          envelope_id: string;
          id: string;
          is_fee: boolean;
          operation_id: string;
          position: number;
          usd_value_cents: number | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          amount_cents: number;
          description?: string;
          envelope_id: string;
          id?: string;
          is_fee?: boolean;
          operation_id: string;
          position?: number;
          usd_value_cents?: number | null;
        };
        Update: {
          account_id?: string;
          amount_cents?: number;
          description?: string;
          envelope_id?: string;
          id?: string;
          is_fee?: boolean;
          operation_id?: string;
          position?: number;
          usd_value_cents?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "income_receipts";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "operations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["last_operation_id"];
          },
        ];
      };
      envelope_goals: {
        Row: {
          created_at: string;
          created_by: string | null;
          currency: string;
          envelope_id: string;
          target_cents: number;
          target_month: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          currency: string;
          envelope_id: string;
          target_cents: number;
          target_month?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          envelope_id?: string;
          target_cents?: number;
          target_month?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "envelope_goals_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "envelope_goals_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: true;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
        ];
      };
      envelopes: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          emoji: string | null;
          id: string;
          is_third_party: boolean;
          name: string;
          position: number;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          emoji?: string | null;
          id?: string;
          is_third_party?: boolean;
          name: string;
          position?: number;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          emoji?: string | null;
          id?: string;
          is_third_party?: boolean;
          name?: string;
          position?: number;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "envelopes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "envelopes_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      expected_incomes: {
        Row: {
          created_at: string;
          created_by: string | null;
          emoji: string | null;
          expected_usd_cents: number;
          id: string;
          month_start: string;
          name: string;
          position: number;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          emoji?: string | null;
          expected_usd_cents: number;
          id?: string;
          month_start: string;
          name: string;
          position?: number;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          emoji?: string | null;
          expected_usd_cents?: number;
          id?: string;
          month_start?: string;
          name?: string;
          position?: number;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "expected_incomes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "expected_incomes_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      household_members: {
        Row: {
          created_at: string;
          display_name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      month_openings: {
        Row: {
          month_start: string;
          open_until: string;
          opened_by: string;
        };
        ComputedFields: never;
        Insert: {
          month_start: string;
          open_until: string;
          opened_by: string;
        };
        Update: {
          month_start?: string;
          open_until?: string;
          opened_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "month_openings_opened_by_fkey";
            columns: ["opened_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      operations: {
        Row: {
          adjustment_reason: string | null;
          created_at: string;
          created_by: string | null;
          date_approximate: boolean;
          description: string;
          id: string;
          income_id: string | null;
          kind: string;
          occurred_on: string;
          service_id: string | null;
          service_month: string | null;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          adjustment_reason?: string | null;
          created_at?: string;
          created_by?: string | null;
          date_approximate?: boolean;
          description?: string;
          id?: string;
          income_id?: string | null;
          kind: string;
          occurred_on: string;
          service_id?: string | null;
          service_month?: string | null;
          updated_by?: string | null;
        };
        Update: {
          adjustment_reason?: string | null;
          created_at?: string;
          created_by?: string | null;
          date_approximate?: boolean;
          description?: string;
          id?: string;
          income_id?: string | null;
          kind?: string;
          occurred_on?: string;
          service_id?: string | null;
          service_month?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "operations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "operations_income_id_fkey";
            columns: ["income_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["expected_income_id"];
          },
          {
            foreignKeyName: "operations_income_id_fkey";
            columns: ["income_id"];
            isOneToOne: false;
            referencedRelation: "expected_incomes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "operations_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "operations_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "operations_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      service_marks: {
        Row: {
          created_at: string;
          created_by: string | null;
          month: string;
          paid_on: string;
          service_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          month: string;
          paid_on: string;
          service_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          month?: string;
          paid_on?: string;
          service_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_marks_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "service_marks_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_marks_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          account_id: string | null;
          charge_day: number;
          created_at: string;
          created_by: string | null;
          currency: string;
          ended_on: string | null;
          envelope_id: string | null;
          every_months: number;
          first_month: string;
          funded_by: string | null;
          id: string;
          name: string;
          price_cents: number;
        };
        ComputedFields: never;
        Insert: {
          account_id?: string | null;
          charge_day: number;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          ended_on?: string | null;
          envelope_id?: string | null;
          every_months?: number;
          first_month: string;
          funded_by?: string | null;
          id?: string;
          name: string;
          price_cents: number;
        };
        Update: {
          account_id?: string | null;
          charge_day?: number;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          ended_on?: string | null;
          envelope_id?: string | null;
          every_months?: number;
          first_month?: string;
          funded_by?: string | null;
          id?: string;
          name?: string;
          price_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: "services_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "services_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      account_ledger: {
        Row: {
          account_id: string | null;
          amount_cents: number | null;
          created_by: string | null;
          currency: string | null;
          date_approximate: boolean | null;
          description: string | null;
          entry_id: string | null;
          envelope_id: string | null;
          is_fee: boolean | null;
          kind: string | null;
          occurred_on: string | null;
          operation_description: string | null;
          operation_id: string | null;
          position: number | null;
          running_balance_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "income_receipts";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "operations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["last_operation_id"];
          },
          {
            foreignKeyName: "operations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      budget_checks: {
        Row: {
          allocated_ves_cents: number | null;
          expected_usd_cents: number | null;
          month_start: string | null;
          planned_usd_cents: number | null;
          received_ves_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      budget_summary: {
        Row: {
          action_note: string | null;
          allocated_usd_cents: number | null;
          allocated_ves_cents: number | null;
          budget_line_id: string | null;
          envelope_id: string | null;
          funding_note: string | null;
          is_delivered: boolean | null;
          month_start: string | null;
          planned_usd_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "budget_lines_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
        ];
      };
      debt_payments: {
        Row: {
          currency: string | null;
          debt_id: string | null;
          paid_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      debt_totals: {
        Row: {
          currency: string | null;
          direction: string | null;
          total_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      envelope_allocations: {
        Row: {
          allocated_usd_cents: number | null;
          allocated_ves_cents: number | null;
          envelope_id: string | null;
          month_start: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
        ];
      };
      envelope_ledger: {
        Row: {
          account_id: string | null;
          amount_cents: number | null;
          created_by: string | null;
          currency: string | null;
          date_approximate: boolean | null;
          description: string | null;
          entry_id: string | null;
          envelope_id: string | null;
          is_fee: boolean | null;
          kind: string | null;
          occurred_on: string | null;
          operation_description: string | null;
          operation_id: string | null;
          position: number | null;
          running_balance_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "income_receipts";
            referencedColumns: ["operation_id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "operations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_operation_id_fkey";
            columns: ["operation_id"];
            isOneToOne: false;
            referencedRelation: "service_summary";
            referencedColumns: ["last_operation_id"];
          },
          {
            foreignKeyName: "operations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "household_members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      expected_income_summary: {
        Row: {
          account_id: string | null;
          currency: string | null;
          emoji: string | null;
          expected_income_id: string | null;
          expected_usd_cents: number | null;
          is_fully_received: boolean | null;
          is_received: boolean | null;
          month_start: string | null;
          name: string | null;
          operation_id: string | null;
          position: number | null;
          receipt_count: number | null;
          received_cents: number | null;
          received_on: string | null;
          received_total_usd_cents: number | null;
          received_usd_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      income_receipts: {
        Row: {
          account_id: string | null;
          created_at: string | null;
          currency: string | null;
          expected_income_id: string | null;
          month_start: string | null;
          operation_id: string | null;
          received_cents: number | null;
          received_on: string | null;
          received_usd_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "operations_income_id_fkey";
            columns: ["expected_income_id"];
            isOneToOne: false;
            referencedRelation: "expected_income_summary";
            referencedColumns: ["expected_income_id"];
          },
          {
            foreignKeyName: "operations_income_id_fkey";
            columns: ["expected_income_id"];
            isOneToOne: false;
            referencedRelation: "expected_incomes";
            referencedColumns: ["id"];
          },
        ];
      };
      service_summary: {
        Row: {
          account_id: string | null;
          charge_day: number | null;
          created_at: string | null;
          currency: string | null;
          ended_on: string | null;
          envelope_id: string | null;
          every_months: number | null;
          first_month: string | null;
          funded_by: string | null;
          id: string | null;
          last_account_id: string | null;
          last_description: string | null;
          last_envelope_id: string | null;
          last_operation_id: string | null;
          last_paid_cents: number | null;
          last_paid_currency: string | null;
          last_paid_on: string | null;
          name: string | null;
          price_cents: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_account_id_fkey";
            columns: ["last_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entries_envelope_id_fkey";
            columns: ["last_envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_envelope_id_fkey";
            columns: ["envelope_id"];
            isOneToOne: false;
            referencedRelation: "envelopes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      account_balances: {
        Args: { as_of?: string };
        Returns: {
          account_id: string;
          archived: boolean;
          balance_cents: number;
          currency: string;
          name: string;
          position: number;
          third_party_cents: number;
        }[];
      };
      after_cutover: { Args: Record<PropertyKey, never>; Returns: boolean };
      archive_unused: {
        Args: { since: string };
        Returns: {
          account_count: number;
          envelope_count: number;
        }[];
      };
      assert_month_open: { Args: { target_day: string }; Returns: undefined };
      assert_operation_shape: { Args: { target: string }; Returns: undefined };
      assert_receipt_shape: { Args: { target: string }; Returns: undefined };
      cell_balances: {
        Args: { as_of?: string };
        Returns: {
          account_id: string;
          balance_cents: number;
          currency: string;
          envelope_id: string;
        }[];
      };
      close_month: { Args: { target_month: string }; Returns: undefined };
      concept_usage: {
        Args: { since: string };
        Returns: {
          account_id: string;
          description: string;
          envelope_id: string;
          kind: string;
          last_on: string;
          uses: number;
        }[];
      };
      currency_totals: {
        Args: { as_of?: string };
        Returns: {
          currency: string;
          own_cents: number;
          third_party_cents: number;
          total_cents: number;
        }[];
      };
      delete_account: { Args: { target_id: string }; Returns: undefined };
      delete_debt: { Args: { debt_id: string }; Returns: Json };
      delete_envelope: { Args: { target_id: string }; Returns: undefined };
      delete_envelope_goal: { Args: { goal_envelope: string }; Returns: Json };
      delete_month: { Args: { target_month: string }; Returns: undefined };
      delete_operation: { Args: { op_id: string }; Returns: Json };
      delete_service: { Args: { service_id: string }; Returns: Json };
      envelope_balances: {
        Args: { as_of?: string };
        Returns: {
          balance_cents: number;
          currency: string;
          envelope_id: string;
        }[];
      };
      envelope_usage: {
        Args: { since: string };
        Returns: {
          account_id: string;
          envelope_id: string;
          uses: number;
        }[];
      };
      is_household_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      month_is_closed: { Args: { target_day: string }; Returns: boolean };
      monthly_envelope_moves: {
        Args: { since: string };
        Returns: {
          currency: string;
          envelope_id: string;
          given_cents: number;
          month: string;
          received_cents: number;
        }[];
      };
      monthly_fees: {
        Args: { since: string };
        Returns: {
          account_id: string;
          currency: string;
          fee_cents: number;
          month: string;
        }[];
      };
      monthly_rates: {
        Args: { since: string };
        Returns: {
          bought_usd_cents: number;
          month: string;
          received_usd_cents: number;
          received_ves_cents: number;
          sold_ves_cents: number;
        }[];
      };
      monthly_spending: {
        Args: { since: string };
        Returns: {
          currency: string;
          envelope_id: string;
          month: string;
          spent_cents: number;
        }[];
      };
      open_month: { Args: { target_month: string }; Returns: string };
      pay_debt: {
        Args: {
          op_date: string;
          op_description: string;
          op_entries: Json;
          op_id: string;
          part_cents?: number;
          target_debt: string;
        };
        Returns: string;
      };
      pay_service: {
        Args: {
          op_date: string;
          op_description: string;
          op_entries: Json;
          op_id: string;
          target_month: string;
          target_service: string;
        };
        Returns: string;
      };
      reset_imported_data: { Args: { include_app_data?: boolean }; Returns: undefined };
      restore_debt: { Args: { snapshot: Json }; Returns: undefined };
      restore_operation: { Args: { snapshot: Json }; Returns: undefined };
      restore_service: { Args: { snapshot: Json }; Returns: undefined };
      save_account: {
        Args: {
          is_archived: boolean;
          new_capture_hints?: string[];
          new_currency: string;
          new_name: string;
          target_id: string;
        };
        Returns: undefined;
      };
      save_debts: { Args: { debt_rows: Json }; Returns: undefined };
      save_envelope: {
        Args: { is_archived: boolean; new_emoji: string; new_name: string; target_id: string };
        Returns: undefined;
      };
      save_envelope_goal: {
        Args: {
          goal_cents: number;
          goal_currency: string;
          goal_envelope: string;
          goal_month?: string;
        };
        Returns: undefined;
      };
      save_month: {
        Args: { income_rows: Json; line_rows: Json; target_month: string };
        Returns: undefined;
      };
      save_operation: {
        Args: {
          op_date: string;
          op_description: string;
          op_entries: Json;
          op_id: string;
          op_kind: string;
        };
        Returns: string;
      };
      save_receipt: {
        Args: {
          op_date: string;
          op_description: string;
          op_entries: Json;
          op_id: string;
          op_income_id: string;
        };
        Returns: string;
      };
      save_service: {
        Args: {
          service_account_id?: string;
          service_charge_day: number;
          service_currency: string;
          service_envelope_id?: string;
          service_every_months: number;
          service_first_month: string;
          service_funded_by?: string;
          service_id: string;
          service_name: string;
          service_price_cents: number;
        };
        Returns: string;
      };
      service_month: {
        Args: { target_month: string };
        Returns: {
          due_on: string;
          marked: boolean;
          month: string;
          operation_id: string;
          paid_cents: number;
          paid_currency: string;
          paid_on: string;
          service_id: string;
        }[];
      };
      set_debt_paid: {
        Args: { debt_id: string; paid: boolean; paid_day?: string };
        Returns: undefined;
      };
      set_service_ended: { Args: { ended: string; service_id: string }; Returns: undefined };
      set_service_paid: {
        Args: { paid: boolean; paid_day?: string; target_month: string; target_service: string };
        Returns: undefined;
      };
      standalone_fees: {
        Args: { since: string };
        Returns: {
          account_id: string;
          amount_cents: number;
          description: string;
          occurred_on: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
