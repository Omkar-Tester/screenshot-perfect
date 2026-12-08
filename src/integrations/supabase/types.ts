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
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          id: string
          incurred_on: string
          maintenance_request_id: string | null
          property_id: string
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          description: string
          id?: string
          incurred_on?: string
          maintenance_request_id?: string | null
          property_id: string
          recorded_by?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          id?: string
          incurred_on?: string
          maintenance_request_id?: string | null
          property_id?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_maintenance_request_id_fkey"
            columns: ["maintenance_request_id"]
            isOneToOne: false
            referencedRelation: "maintenance_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          billing_month: string
          created_at: string
          created_by: string | null
          due_date: string
          electricity_amount: number
          electricity_rate: number
          electricity_units: number
          id: string
          property_id: string
          rent_amount: number
          room_id: string
          tenant_id: string
          total_amount: number | null
        }
        ComputedFields: never
        Insert: {
          billing_month: string
          created_at?: string
          created_by?: string | null
          due_date: string
          electricity_amount?: number
          electricity_rate?: number
          electricity_units?: number
          id?: string
          property_id: string
          rent_amount: number
          room_id: string
          tenant_id: string
          total_amount?: never
        }
        Update: {
          billing_month?: string
          created_at?: string
          created_by?: string | null
          due_date?: string
          electricity_amount?: number
          electricity_rate?: number
          electricity_units?: number
          id?: string
          property_id?: string
          rent_amount?: number
          room_id?: string
          tenant_id?: string
          total_amount?: never
        }
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_room_id_property_id_fkey"
            columns: ["room_id", "property_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "invoices_tenant_id_property_id_fkey"
            columns: ["tenant_id", "property_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id", "property_id"]
          },
        ]
      }
      maintenance_requests: {
        Row: {
          created_at: string
          description: string
          id: string
          property_id: string
          requested_on: string
          resolved_on: string | null
          room_id: string | null
          status: Database["public"]["Enums"]["maintenance_status"]
          submitted_by: string | null
          tenant_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          property_id: string
          requested_on?: string
          resolved_on?: string | null
          room_id?: string | null
          status?: Database["public"]["Enums"]["maintenance_status"]
          submitted_by?: string | null
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          property_id?: string
          requested_on?: string
          resolved_on?: string | null
          room_id?: string | null
          status?: Database["public"]["Enums"]["maintenance_status"]
          submitted_by?: string | null
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_requests_room_id_property_id_fkey"
            columns: ["room_id", "property_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "maintenance_requests_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      meter_readings: {
        Row: {
          billing_month: string
          created_at: string
          current_reading: number
          electricity_charges: number | null
          id: string
          previous_reading: number
          property_id: string
          rate_per_unit: number
          recorded_by: string | null
          room_id: string
          units_consumed: number | null
        }
        ComputedFields: never
        Insert: {
          billing_month: string
          created_at?: string
          current_reading: number
          electricity_charges?: never
          id?: string
          previous_reading?: number
          property_id: string
          rate_per_unit: number
          recorded_by?: string | null
          room_id: string
          units_consumed?: never
        }
        Update: {
          billing_month?: string
          created_at?: string
          current_reading?: number
          electricity_charges?: never
          id?: string
          previous_reading?: number
          property_id?: string
          rate_per_unit?: number
          recorded_by?: string | null
          room_id?: string
          units_consumed?: never
        }
        Relationships: [
          {
            foreignKeyName: "meter_readings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meter_readings_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meter_readings_room_id_property_id_fkey"
            columns: ["room_id", "property_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id", "property_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          electricity_component: number
          id: string
          invoice_id: string
          notes: string | null
          paid_at: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          property_id: string
          recorded_by: string | null
          rent_component: number
          tenant_id: string
          transaction_reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          electricity_component?: number
          id?: string
          invoice_id: string
          notes?: string | null
          paid_at?: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          property_id: string
          recorded_by?: string | null
          rent_component?: number
          tenant_id: string
          transaction_reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          electricity_component?: number
          id?: string
          invoice_id?: string
          notes?: string | null
          paid_at?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          property_id?: string
          recorded_by?: string | null
          rent_component?: number
          tenant_id?: string
          transaction_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_property_id_fkey"
            columns: ["invoice_id", "property_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "payments_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_property_id_fkey"
            columns: ["tenant_id", "property_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id", "property_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          city: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          postal_code: string | null
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          postal_code?: string | null
          state: string
          updated_at?: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          postal_code?: string | null
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      property_managers: {
        Row: {
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_managers_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_managers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_agreements: {
        Row: {
          created_at: string
          created_by: string | null
          document_path: string | null
          end_date: string
          id: string
          notes: string | null
          property_id: string
          security_deposit: number
          start_date: string
          status: Database["public"]["Enums"]["agreement_status"]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          document_path?: string | null
          end_date: string
          id?: string
          notes?: string | null
          property_id: string
          security_deposit?: number
          start_date: string
          status?: Database["public"]["Enums"]["agreement_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_path?: string | null
          end_date?: string
          id?: string
          notes?: string | null
          property_id?: string
          security_deposit?: number
          start_date?: string
          status?: Database["public"]["Enums"]["agreement_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_agreements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_agreements_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_agreements_tenant_id_property_id_fkey"
            columns: ["tenant_id", "property_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id", "property_id"]
          },
        ]
      }
      rooms: {
        Row: {
          area_sqft: number
          created_at: string
          electricity_rate: number
          floor: string | null
          id: string
          initial_meter_reading: number
          monthly_rent: number
          notes: string | null
          property_id: string
          room_number: string
          security_deposit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_sqft?: number
          created_at?: string
          electricity_rate?: number
          floor?: string | null
          id?: string
          initial_meter_reading?: number
          monthly_rent?: number
          notes?: string | null
          property_id: string
          room_number: string
          security_deposit?: number
          updated_at?: string
        }
        Update: {
          area_sqft?: number
          created_at?: string
          electricity_rate?: number
          floor?: string | null
          id?: string
          initial_meter_reading?: number
          monthly_rent?: number
          notes?: string | null
          property_id?: string
          room_number?: string
          security_deposit?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          identification_document_path: string | null
          move_in_date: string
          move_out_date: string | null
          notes: string | null
          phone: string
          property_id: string
          room_id: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          identification_document_path?: string | null
          move_in_date?: string
          move_out_date?: string | null
          notes?: string | null
          phone: string
          property_id: string
          room_id: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          identification_document_path?: string | null
          move_in_date?: string
          move_out_date?: string | null
          notes?: string | null
          phone?: string
          property_id?: string
          room_id?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenants_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenants_room_id_property_id_fkey"
            columns: ["room_id", "property_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id", "property_id"]
          },
          {
            foreignKeyName: "tenants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target_user: string
        }
        Returns: undefined
      }
      can_access_property: { Args: { _property_id: string }; Returns: boolean }
      can_manage_document: { Args: { _path: string }; Returns: boolean }
      can_manage_property: { Args: { _property_id: string }; Returns: boolean }
      can_view_tenant_document: { Args: { _path: string }; Returns: boolean }
      generate_monthly_invoices: {
        Args: { _billing_month: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      agreement_status: "draft" | "active" | "expired" | "terminated"
      app_role: "admin" | "property_manager" | "tenant"
      maintenance_status: "open" | "in_progress" | "resolved" | "cancelled"
      payment_method: "cash" | "bank_transfer" | "upi" | "razorpay"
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
    Enums: {
      agreement_status: ["draft", "active", "expired", "terminated"],
      app_role: ["admin", "property_manager", "tenant"],
      maintenance_status: ["open", "in_progress", "resolved", "cancelled"],
      payment_method: ["cash", "bank_transfer", "upi", "razorpay"],
    },
  },
} as const
