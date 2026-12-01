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
      course_plan_sessions: {
        Row: {
          conducted: boolean
          course_id: string
          course_outcome: string
          created_at: string
          faculty_id: string
          id: string
          plan_date: string
          reading_material: string
          resource_id: string | null
          taught_notes: string
          teaching_method: string
          topic: string
          unit: string
          updated_at: string
        }
        Insert: {
          conducted?: boolean
          course_id: string
          course_outcome?: string
          created_at?: string
          faculty_id: string
          id?: string
          plan_date: string
          reading_material?: string
          resource_id?: string | null
          taught_notes?: string
          teaching_method?: string
          topic: string
          unit?: string
          updated_at?: string
        }
        Update: {
          conducted?: boolean
          course_id?: string
          course_outcome?: string
          created_at?: string
          faculty_id?: string
          id?: string
          plan_date?: string
          reading_material?: string
          resource_id?: string | null
          taught_notes?: string
          teaching_method?: string
          topic?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_plan_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "faculty_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_plan_sessions_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "course_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      course_resources: {
        Row: {
          created_at: string
          description: string
          division: string
          faculty_id: string
          faculty_name: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          mime_type: string
          subject: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string
          division?: string
          faculty_id: string
          faculty_name?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          mime_type?: string
          subject: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          division?: string
          faculty_id?: string
          faculty_name?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          mime_type?: string
          subject?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_resources_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_attendance_workspaces: {
        Row: {
          data: Json
          faculty_id: string
          updated_at: string
          version: number
        }
        Insert: {
          data?: Json
          faculty_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          data?: Json
          faculty_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "faculty_attendance_workspaces_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_courses: {
        Row: {
          batch: string
          course_code: string
          created_at: string
          division: string
          faculty_id: string
          id: string
          load_type: string
          subject: string
          year: string
        }
        Insert: {
          batch?: string
          course_code?: string
          created_at?: string
          division?: string
          faculty_id: string
          id?: string
          load_type?: string
          subject: string
          year?: string
        }
        Update: {
          batch?: string
          course_code?: string
          created_at?: string
          division?: string
          faculty_id?: string
          id?: string
          load_type?: string
          subject?: string
          year?: string
        }
        Relationships: []
      }
      leave_applications: {
        Row: {
          created_at: string
          division: string | null
          from_date: string
          id: string
          reason: string
          reviewed_at: string | null
          reviewer_name: string
          reviewer_note: string
          roll_no: string | null
          status: string
          student_id: string
          student_name: string
          to_date: string
        }
        Insert: {
          created_at?: string
          division?: string | null
          from_date: string
          id?: string
          reason: string
          reviewed_at?: string | null
          reviewer_name?: string
          reviewer_note?: string
          roll_no?: string | null
          status?: string
          student_id?: string
          student_name?: string
          to_date: string
        }
        Update: {
          created_at?: string
          division?: string | null
          from_date?: string
          id?: string
          reason?: string
          reviewed_at?: string | null
          reviewer_name?: string
          reviewer_note?: string
          roll_no?: string | null
          status?: string
          student_id?: string
          student_name?: string
          to_date?: string
        }
        Relationships: []
      }
      lecture_feedback: {
        Row: {
          comment: string
          created_at: string
          faculty_id: string
          id: string
          rating: number
          student_id: string
          subject: string
        }
        Insert: {
          comment?: string
          created_at?: string
          faculty_id: string
          id?: string
          rating: number
          student_id?: string
          subject: string
        }
        Update: {
          comment?: string
          created_at?: string
          faculty_id?: string
          id?: string
          rating?: number
          student_id?: string
          subject?: string
        }
        Relationships: []
      }
      notices: {
        Row: {
          audience: string
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          title: string
        }
        Insert: {
          audience?: string
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          audience?: string
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      profile_details: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          department: string | null
          division: string | null
          email: string
          full_name: string
          id: string
          program: string | null
          roll_no: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          division?: string | null
          email?: string
          full_name?: string
          id: string
          program?: string | null
          roll_no?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          division?: string | null
          email?: string
          full_name?: string
          id?: string
          program?: string | null
          roll_no?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      staff_invitations: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string
          email: string
          expires_at: string
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
        }
        Insert: {
          code_hash: string
          created_at?: string
          created_by: string
          email: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
        }
        Relationships: []
      }
      student_attendance_records: {
        Row: {
          class_id: string
          class_title: string
          faculty_id: string
          faculty_name: string
          present: boolean
          roll_no: string
          saved_at: string
          session_date: string
          session_id: string
          slots: string[]
          subject: string
        }
        Insert: {
          class_id: string
          class_title?: string
          faculty_id: string
          faculty_name?: string
          present: boolean
          roll_no: string
          saved_at?: string
          session_date: string
          session_id: string
          slots?: string[]
          subject?: string
        }
        Update: {
          class_id?: string
          class_title?: string
          faculty_id?: string
          faculty_name?: string
          present?: boolean
          roll_no?: string
          saved_at?: string
          session_date?: string
          session_id?: string
          slots?: string[]
          subject?: string
        }
        Relationships: []
      }
      test_marks: {
        Row: {
          division: string
          faculty_id: string
          faculty_name: string
          id: string
          marks: number | null
          max_marks: number
          roll_no: string
          student_name: string
          subject: string
          test_name: string
          updated_at: string
        }
        Insert: {
          division: string
          faculty_id?: string
          faculty_name?: string
          id?: string
          marks?: number | null
          max_marks: number
          roll_no: string
          student_name?: string
          subject: string
          test_name: string
          updated_at?: string
        }
        Update: {
          division?: string
          faculty_id?: string
          faculty_name?: string
          id?: string
          marks?: number | null
          max_marks?: number
          roll_no?: string
          student_name?: string
          subject?: string
          test_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      create_staff_invitation: {
        Args: {
          invite_code: string
          target_email: string
          target_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_official_mca_roll: { Args: { r: string }; Returns: boolean }
      list_faculty_for_feedback: {
        Args: never
        Returns: {
          full_name: string
          id: string
        }[]
      }
      manage_staff_role: {
        Args: {
          target_role: Database["public"]["Enums"]["app_role"]
          target_user: string
        }
        Returns: undefined
      }
      my_feedback_summary: {
        Args: never
        Returns: {
          average: number
          comments: string[]
          r1: number
          r2: number
          r3: number
          r4: number
          r5: number
          responses: number
          subject: string
        }[]
      }
      review_leave: {
        Args: { decision: string; leave_id: string; note: string }
        Returns: undefined
      }
      revoke_staff_invitation: {
        Args: { invitation_id: string }
        Returns: undefined
      }
      staff_set_student_roll_no: {
        Args: { new_roll: string; student_email: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "student" | "faculty" | "admin"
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
      app_role: ["student", "faculty", "admin"],
    },
  },
} as const
