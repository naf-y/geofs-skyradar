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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      acars_messages: {
        Row: {
          callsign: string
          created_at: string
          id: string
          message: string
          pilot_id: string
        }
        ComputedFields: never
        Insert: {
          callsign: string
          created_at?: string
          id?: string
          message: string
          pilot_id: string
        }
        Update: {
          callsign?: string
          created_at?: string
          id?: string
          message?: string
          pilot_id?: string
        }
        Relationships: []
      }
      aircraft_photo_library: {
        Row: {
          aircraft: string
          airline: string
          content_type: string
          created_at: string
          credit: string
          id: string
          license: string
          source_url: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          aircraft: string
          airline: string
          content_type: string
          created_at?: string
          credit: string
          id?: string
          license: string
          source_url: string
          storage_path: string
        }
        Update: {
          aircraft?: string
          airline?: string
          content_type?: string
          created_at?: string
          credit?: string
          id?: string
          license?: string
          source_url?: string
          storage_path?: string
        }
        Relationships: []
      }
      aircraft_photos: {
        Row: {
          aircraft: string
          content_type: string
          reviewed_at: string | null
          status: string
          storage_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aircraft: string
          content_type: string
          reviewed_at?: string | null
          status?: string
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aircraft?: string
          content_type?: string
          reviewed_at?: string | null
          status?: string
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      callsign_tags: {
        Row: {
          callsign: string
          color: string
          created_at: string
          label: string | null
        }
        ComputedFields: never
        Insert: {
          callsign: string
          color?: string
          created_at?: string
          label?: string | null
        }
        Update: {
          callsign?: string
          color?: string
          created_at?: string
          label?: string | null
        }
        Relationships: []
      }
      flight_history: {
        Row: {
          aircraft: string | null
          arrival: string | null
          callsign: string
          departure: string | null
          distance_nm: number
          ended_at: string
          id: string
          max_altitude: number
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aircraft?: string | null
          arrival?: string | null
          callsign: string
          departure?: string | null
          distance_nm?: number
          ended_at?: string
          id?: string
          max_altitude?: number
          started_at?: string
          user_id: string
        }
        Update: {
          aircraft?: string | null
          arrival?: string | null
          callsign?: string
          departure?: string | null
          distance_nm?: number
          ended_at?: string
          id?: string
          max_altitude?: number
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      flight_positions: {
        Row: {
          altitude: number | null
          id: string
          lat: number
          lon: number
          pilot_id: string
          recorded_at: string
        }
        ComputedFields: never
        Insert: {
          altitude?: number | null
          id?: string
          lat: number
          lon: number
          pilot_id: string
          recorded_at?: string
        }
        Update: {
          altitude?: number | null
          id?: string
          lat?: number
          lon?: number
          pilot_id?: string
          recorded_at?: string
        }
        Relationships: []
      }
      flight_watchers: {
        Row: {
          pilot_id: string
          seen_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          pilot_id: string
          seen_at?: string
          viewer_id: string
        }
        Update: {
          pilot_id?: string
          seen_at?: string
          viewer_id?: string
        }
        Relationships: []
      }
      flights: {
        Row: {
          aircraft: string | null
          airline: string | null
          altitude: number
          arrival: string | null
          callsign: string
          departure: string | null
          gear_position: number | null
          geofs_id: string | null
          heading: number
          is_owner: boolean
          lat: number
          lon: number
          pilot_id: string
          pitch: number
          roll: number
          route: Json | null
          speed: number
          squawk: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aircraft?: string | null
          airline?: string | null
          altitude?: number
          arrival?: string | null
          callsign: string
          departure?: string | null
          gear_position?: number | null
          geofs_id?: string | null
          heading?: number
          is_owner?: boolean
          lat: number
          lon: number
          pilot_id: string
          pitch?: number
          roll?: number
          route?: Json | null
          speed?: number
          squawk?: string
          updated_at?: string
        }
        Update: {
          aircraft?: string | null
          airline?: string | null
          altitude?: number
          arrival?: string | null
          callsign?: string
          departure?: string | null
          gear_position?: number | null
          geofs_id?: string | null
          heading?: number
          is_owner?: boolean
          lat?: number
          lon?: number
          pilot_id?: string
          pitch?: number
          roll?: number
          route?: Json | null
          speed?: number
          squawk?: string
          updated_at?: string
        }
        Relationships: []
      }
      pilot_profiles: {
        Row: {
          callsign: string | null
          display_name: string | null
          geofs_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          callsign?: string | null
          display_name?: string | null
          geofs_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          callsign?: string | null
          display_name?: string | null
          geofs_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pilot_tokens: {
        Row: {
          created_at: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      radar_access: {
        Row: {
          callsign: string
          created_at: string
          geofs_id: string
          pilot_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          callsign: string
          created_at?: string
          geofs_id: string
          pilot_id?: string
          token_hash: string
        }
        Update: {
          callsign?: string
          created_at?: string
          geofs_id?: string
          pilot_id?: string
          token_hash?: string
        }
        Relationships: []
      }
      radar_pilots: {
        Row: {
          callsign: string
          geofs_id: string
          pilot_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          callsign: string
          geofs_id: string
          pilot_id: string
          updated_at?: string
        }
        Update: {
          callsign?: string
          geofs_id?: string
          pilot_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
