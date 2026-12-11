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
      bookings: {
        Row: {
          created_at: string
          created_by: string | null
          fare: number
          id: string
          ride_date: string
          rider_id: string
          slot: Database["public"]["Enums"]["trip_slot"]
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fare?: number
          id?: string
          ride_date: string
          rider_id: string
          slot: Database["public"]["Enums"]["trip_slot"]
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fare?: number
          id?: string
          ride_date?: string
          rider_id?: string
          slot?: Database["public"]["Enums"]["trip_slot"]
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "ledger"
            referencedColumns: ["rider_id"]
          },
          {
            foreignKeyName: "bookings_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          note: string | null
          paid_on: string
          recorded_by: string | null
          rider_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          recorded_by?: string | null
          rider_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          recorded_by?: string | null
          rider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "ledger"
            referencedColumns: ["rider_id"]
          },
          {
            foreignKeyName: "payments_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          fri: Database["public"]["Enums"]["plan_choice"]
          mon: Database["public"]["Enums"]["plan_choice"]
          rider_id: string
          thu: Database["public"]["Enums"]["plan_choice"]
          tue: Database["public"]["Enums"]["plan_choice"]
          updated_at: string
          wed: Database["public"]["Enums"]["plan_choice"]
        }
        ComputedFields: never
        Insert: {
          fri?: Database["public"]["Enums"]["plan_choice"]
          mon?: Database["public"]["Enums"]["plan_choice"]
          rider_id: string
          thu?: Database["public"]["Enums"]["plan_choice"]
          tue?: Database["public"]["Enums"]["plan_choice"]
          updated_at?: string
          wed?: Database["public"]["Enums"]["plan_choice"]
        }
        Update: {
          fri?: Database["public"]["Enums"]["plan_choice"]
          mon?: Database["public"]["Enums"]["plan_choice"]
          rider_id?: string
          thu?: Database["public"]["Enums"]["plan_choice"]
          tue?: Database["public"]["Enums"]["plan_choice"]
          updated_at?: string
          wed?: Database["public"]["Enums"]["plan_choice"]
        }
        Relationships: [
          {
            foreignKeyName: "plans_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: true
            referencedRelation: "ledger"
            referencedColumns: ["rider_id"]
          },
          {
            foreignKeyName: "plans_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: true
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_driver: boolean
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          is_driver?: boolean
          phone?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_driver?: boolean
          phone?: string | null
        }
        Relationships: []
      }
      riders: {
        Row: {
          active: boolean
          approved: boolean
          created_at: string
          id: string
          name: string
          phone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved?: boolean
          created_at?: string
          id?: string
          name: string
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          active?: boolean
          approved?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      settings: {
        Row: {
          depart_back: string
          depart_to: string
          fare: number
          id: number
          office: string
          pickup: string
          seats: number
          timezone: string
          upi_id: string | null
          upi_name: string | null
          workdays: number[]
        }
        ComputedFields: never
        Insert: {
          depart_back?: string
          depart_to?: string
          fare?: number
          id?: number
          office?: string
          pickup?: string
          seats?: number
          timezone?: string
          upi_id?: string | null
          upi_name?: string | null
          workdays?: number[]
        }
        Update: {
          depart_back?: string
          depart_to?: string
          fare?: number
          id?: number
          office?: string
          pickup?: string
          seats?: number
          timezone?: string
          upi_id?: string | null
          upi_name?: string | null
          workdays?: number[]
        }
        Relationships: []
      }
    }
    Views: {
      ledger: {
        Row: {
          active: boolean | null
          balance: number | null
          fare_total: number | null
          name: string | null
          paid_total: number | null
          rider_id: string | null
          rides_taken: number | null
          upcoming: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      apply_plan: { Args: { p_rider: string }; Returns: number }
      fill_week: { Args: { start_date?: string }; Returns: number }
      is_driver: { Args: Record<PropertyKey, never>; Returns: boolean }
      local_today: { Args: Record<PropertyKey, never>; Returns: string }
      my_rider_id: { Args: Record<PropertyKey, never>; Returns: string }
      plan_for: {
        Args: {
          d: string
          p: Omit<
            Database["public"]["Tables"]["plans"]["Row"],
            Database["public"]["Tables"]["plans"]["ComputedFields"]
          >
        }
        Returns: Database["public"]["Enums"]["plan_choice"]
      }
    }
    Enums: {
      plan_choice: "off" | "to" | "back" | "both"
      trip_slot: "to" | "back"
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
      plan_choice: ["off", "to", "back", "both"],
      trip_slot: ["to", "back"],
    },
  },
} as const

