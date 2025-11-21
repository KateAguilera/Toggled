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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      brand_assets: {
        Row: {
          colours: string[] | null
          created_at: string
          fonts: string[] | null
          id: string
          images: string[] | null
          logo_url: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          colours?: string[] | null
          created_at?: string
          fonts?: string[] | null
          id?: string
          images?: string[] | null
          logo_url?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          colours?: string[] | null
          created_at?: string
          fonts?: string[] | null
          id?: string
          images?: string[] | null
          logo_url?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_assets_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_voice: {
        Row: {
          audience: string | null
          bio: string | null
          competitors: string[] | null
          created_at: string
          id: string
          keywords: string[] | null
          tone: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          audience?: string | null
          bio?: string | null
          competitors?: string[] | null
          created_at?: string
          id?: string
          keywords?: string[] | null
          tone?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          audience?: string | null
          bio?: string | null
          competitors?: string[] | null
          created_at?: string
          id?: string
          keywords?: string[] | null
          tone?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_voice_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          brand_images: string | null
          brand_kit_json: string | null
          brand_name: string
          brand_story: string | null
          colours: string | null
          created_at: string | null
          id: string
          logo_url: string | null
          tone_of_voice: string | null
          user_id: string
        }
        Insert: {
          brand_images?: string | null
          brand_kit_json?: string | null
          brand_name: string
          brand_story?: string | null
          colours?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          tone_of_voice?: string | null
          user_id: string
        }
        Update: {
          brand_images?: string | null
          brand_kit_json?: string | null
          brand_name?: string
          brand_story?: string | null
          colours?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          tone_of_voice?: string | null
          user_id?: string
        }
        Relationships: []
      }
      content_requests: {
        Row: {
          brand_id: string
          content_type: string
          created_at: string | null
          id: string
          request_text: string
          status: string
          user_id: string
          workspace_id: string | null
        }
        Insert: {
          brand_id: string
          content_type: string
          created_at?: string | null
          id?: string
          request_text: string
          status?: string
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          brand_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          request_text?: string
          status?: string
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_requests_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_requests_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_content: {
        Row: {
          brand_id: string
          caption: string
          content_request_id: string | null
          created_at: string | null
          cta: string
          generated_image_url: string | null
          hashtags: string
          headline: string | null
          id: string
          image_prompt: string
          recommended_template_id: string | null
          render_data: Json | null
          subheadline: string | null
          template_id: string | null
          user_id: string
          workspace_id: string | null
        }
        Insert: {
          brand_id: string
          caption: string
          content_request_id?: string | null
          created_at?: string | null
          cta: string
          generated_image_url?: string | null
          hashtags: string
          headline?: string | null
          id?: string
          image_prompt: string
          recommended_template_id?: string | null
          render_data?: Json | null
          subheadline?: string | null
          template_id?: string | null
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          brand_id?: string
          caption?: string
          content_request_id?: string | null
          created_at?: string | null
          cta?: string
          generated_image_url?: string | null
          hashtags?: string
          headline?: string | null
          id?: string
          image_prompt?: string
          recommended_template_id?: string | null
          render_data?: Json | null
          subheadline?: string | null
          template_id?: string | null
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_content_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_content_content_request_id_fkey"
            columns: ["content_request_id"]
            isOneToOne: false
            referencedRelation: "content_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_content_recommended_template_id_fkey"
            columns: ["recommended_template_id"]
            isOneToOne: false
            referencedRelation: "static_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_content_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "static_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_content_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          created_at: string | null
          file_url: string
          id: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          file_url: string
          id?: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          file_url?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      scheduled_posts: {
        Row: {
          brand_id: string
          content_type: string
          created_at: string | null
          error_message: string | null
          generated_content_id: string | null
          id: string
          platform: string
          scheduled_date: string
          scheduled_time: string
          status: string
          user_id: string
          video_content_id: string | null
          workspace_id: string | null
        }
        Insert: {
          brand_id: string
          content_type: string
          created_at?: string | null
          error_message?: string | null
          generated_content_id?: string | null
          id?: string
          platform: string
          scheduled_date: string
          scheduled_time: string
          status?: string
          user_id: string
          video_content_id?: string | null
          workspace_id?: string | null
        }
        Update: {
          brand_id?: string
          content_type?: string
          created_at?: string | null
          error_message?: string | null
          generated_content_id?: string | null
          id?: string
          platform?: string
          scheduled_date?: string
          scheduled_time?: string
          status?: string
          user_id?: string
          video_content_id?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_posts_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_posts_generated_content_id_fkey"
            columns: ["generated_content_id"]
            isOneToOne: false
            referencedRelation: "generated_content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_posts_video_content_id_fkey"
            columns: ["video_content_id"]
            isOneToOne: false
            referencedRelation: "video_content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_posts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      static_templates: {
        Row: {
          created_at: string | null
          id: string
          template_image_preview_url: string | null
          template_json: string
          template_name: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          template_image_preview_url?: string | null
          template_json: string
          template_name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          template_image_preview_url?: string | null
          template_json?: string
          template_name?: string
        }
        Relationships: []
      }
      templates: {
        Row: {
          ai_prompt: string
          category: string
          content_type: string
          created_at: string
          description: string
          id: string
          name: string
          preview_image_url: string | null
        }
        Insert: {
          ai_prompt: string
          category: string
          content_type: string
          created_at?: string
          description: string
          id?: string
          name: string
          preview_image_url?: string | null
        }
        Update: {
          ai_prompt?: string
          category?: string
          content_type?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          preview_image_url?: string | null
        }
        Relationships: []
      }
      user_integrations: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string | null
          id: string
          platform: string
          platform_user_id: string | null
          platform_username: string | null
          refresh_token: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          expires_at?: string | null
          id?: string
          platform: string
          platform_user_id?: string | null
          platform_username?: string | null
          refresh_token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          platform?: string
          platform_user_id?: string | null
          platform_username?: string | null
          refresh_token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_content: {
        Row: {
          ai_caption: string | null
          ai_hashtags: string | null
          ai_hook: string | null
          brand_id: string
          cover_image_url: string | null
          created_at: string | null
          file_url: string
          id: string
          user_id: string
          workspace_id: string | null
        }
        Insert: {
          ai_caption?: string | null
          ai_hashtags?: string | null
          ai_hook?: string | null
          brand_id: string
          cover_image_url?: string | null
          created_at?: string | null
          file_url: string
          id?: string
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          ai_caption?: string | null
          ai_hashtags?: string | null
          ai_hook?: string | null
          brand_id?: string
          cover_image_url?: string | null
          created_at?: string | null
          file_url?: string
          id?: string
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_content_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_content_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      visual_templates: {
        Row: {
          category: string
          created_at: string
          id: string
          layout: Json
          name: string
          preview_image_url: string | null
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          layout: Json
          name: string
          preview_image_url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          layout?: Json
          name?: string
          preview_image_url?: string | null
        }
        Relationships: []
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_integrations_safe: {
        Args: never
        Returns: {
          created_at: string
          expires_at: string
          id: string
          platform: string
          platform_user_id: string
          platform_username: string
          updated_at: string
        }[]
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
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
