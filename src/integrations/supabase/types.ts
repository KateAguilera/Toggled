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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      brand_assets: {
        Row: {
          colours: string[] | null
          created_at: string
          fonts: string[] | null
          id: string
          image_tags: string[] | null
          image_tags_v2: Json
          images: string[] | null
          logo_url: string | null
          style_profile_cache: Json | null
          style_profile_cache_updated_at: string | null
          style_reference_active_urls: string[] | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          colours?: string[] | null
          created_at?: string
          fonts?: string[] | null
          id?: string
          image_tags?: string[] | null
          image_tags_v2?: Json
          images?: string[] | null
          logo_url?: string | null
          style_profile_cache?: Json | null
          style_profile_cache_updated_at?: string | null
          style_reference_active_urls?: string[] | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          colours?: string[] | null
          created_at?: string
          fonts?: string[] | null
          id?: string
          image_tags?: string[] | null
          image_tags_v2?: Json
          images?: string[] | null
          logo_url?: string | null
          style_profile_cache?: Json | null
          style_profile_cache_updated_at?: string | null
          style_reference_active_urls?: string[] | null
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
      brand_dna: {
        Row: {
          audience_description: string | null
          brand_images: string[] | null
          brand_name: string | null
          brand_summary: string | null
          brand_values: string[] | null
          colour_palette: string[] | null
          created_at: string | null
          example_copy: string[] | null
          example_images: string[] | null
          id: string
          logo_url: string | null
          tone_of_voice: string | null
          updated_at: string | null
          workspace_id: string
        }
        Insert: {
          audience_description?: string | null
          brand_images?: string[] | null
          brand_name?: string | null
          brand_summary?: string | null
          brand_values?: string[] | null
          colour_palette?: string[] | null
          created_at?: string | null
          example_copy?: string[] | null
          example_images?: string[] | null
          id?: string
          logo_url?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          workspace_id: string
        }
        Update: {
          audience_description?: string | null
          brand_images?: string[] | null
          brand_name?: string | null
          brand_summary?: string | null
          brand_values?: string[] | null
          colour_palette?: string[] | null
          created_at?: string | null
          example_copy?: string[] | null
          example_images?: string[] | null
          id?: string
          logo_url?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_dna_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_settings: {
        Row: {
          about: string | null
          audience: string | null
          brand_images: Json | null
          brand_name: string
          brand_vibe: string | null
          business_name: string | null
          brand_values: Json | null
          colors: string[] | null
          colours: Json | null
          content_examples: string[] | null
          created_at: string | null
          domain: string | null
          example_images: string[] | null
          font_family: string | null
          fonts: string[] | null
          id: string
          image_style: string | null
          industry: string | null
          instagram_handle: string | null
          keywords: string[] | null
          layout_family: string | null
          location: string | null
          logo_url: string | null
          primary_colour: string | null
          preferred_on_image_text_colour: string | null
          secondary_colour: string | null
          summary: string | null
          tagline: string | null
          tone: string | null
          tone_of_voice: string | null
          updated_at: string | null
          values: Json | null
          workspace_id: string
        }
        Insert: {
          about?: string | null
          audience?: string | null
          brand_images?: Json | null
          brand_name: string
          brand_vibe?: string | null
          business_name?: string | null
          brand_values?: Json | null
          colors?: string[] | null
          colours?: Json | null
          content_examples?: string[] | null
          created_at?: string | null
          domain?: string | null
          example_images?: string[] | null
          font_family?: string | null
          fonts?: string[] | null
          id?: string
          image_style?: string | null
          industry?: string | null
          instagram_handle?: string | null
          keywords?: string[] | null
          layout_family?: string | null
          location?: string | null
          logo_url?: string | null
          primary_colour?: string | null
          preferred_on_image_text_colour?: string | null
          secondary_colour?: string | null
          summary?: string | null
          tagline?: string | null
          tone?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          values?: Json | null
          workspace_id: string
        }
        Update: {
          about?: string | null
          audience?: string | null
          brand_images?: Json | null
          brand_name?: string
          brand_vibe?: string | null
          business_name?: string | null
          brand_values?: Json | null
          colors?: string[] | null
          colours?: Json | null
          content_examples?: string[] | null
          created_at?: string | null
          domain?: string | null
          example_images?: string[] | null
          font_family?: string | null
          fonts?: string[] | null
          id?: string
          image_style?: string | null
          industry?: string | null
          instagram_handle?: string | null
          keywords?: string[] | null
          layout_family?: string | null
          location?: string | null
          logo_url?: string | null
          primary_colour?: string | null
          preferred_on_image_text_colour?: string | null
          secondary_colour?: string | null
          summary?: string | null
          tagline?: string | null
          tone?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          values?: Json | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_settings_workspace_id_fkey"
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
      campaign_definitions: {
        Row: {
          active_window: unknown
          ai_prompt: string
          category: string
          created_at: string
          creatives: Json
          creative_direction: string | null
          description: string
          id: string
          priority: number
          title: string
          updated_at: string
        }
        Insert: {
          active_window?: unknown
          ai_prompt: string
          category: string
          created_at?: string
          creatives: Json
          creative_direction?: string | null
          description: string
          id: string
          priority?: number
          title: string
          updated_at?: string
        }
        Update: {
          active_window?: unknown
          ai_prompt?: string
          category?: string
          created_at?: string
          creatives?: Json
          creative_direction?: string | null
          description?: string
          id?: string
          priority?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          campaign_type: string | null
          created_at: string | null
          creative_direction: string | null
          description: string | null
          id: string
          industry: string | null
          preset_id: string | null
          prompt: string
          social_copy: Json | null
          templates_version: string | null
          title: string
          updated_at: string | null
          workspace_id: string
        }
        Insert: {
          campaign_type?: string | null
          created_at?: string | null
          creative_direction?: string | null
          description?: string | null
          id?: string
          industry?: string | null
          preset_id?: string | null
          prompt: string
          social_copy?: Json | null
          templates_version?: string | null
          title: string
          updated_at?: string | null
          workspace_id: string
        }
        Update: {
          campaign_type?: string | null
          created_at?: string | null
          creative_direction?: string | null
          description?: string | null
          id?: string
          industry?: string | null
          preset_id?: string | null
          prompt?: string
          social_copy?: Json | null
          templates_version?: string | null
          title?: string
          updated_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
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
      creative_platform_variants: {
        Row: {
          created_at: string | null
          creative_id: string
          height: number
          id: string
          image_url: string
          platform: string
          updated_at: string | null
          variant_type: string
          width: number
        }
        Insert: {
          created_at?: string | null
          creative_id: string
          height: number
          id?: string
          image_url: string
          platform: string
          updated_at?: string | null
          variant_type: string
          width: number
        }
        Update: {
          created_at?: string | null
          creative_id?: string
          height?: number
          id?: string
          image_url?: string
          platform?: string
          updated_at?: string | null
          variant_type?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "creative_platform_variants_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "creatives"
            referencedColumns: ["id"]
          },
        ]
      }
      creatives: {
        Row: {
          ai_html: string | null
          ai_image_url: string | null
          airdrop_accept_color: string | null
          airdrop_ignore_color: string | null
          aspect_ratio: string
          background_image_url: string | null
          background_source: string | null
          background_variants: Json | null
          brand_logo_url: string | null
          campaign_id: string
          caption_text: string | null
          content_text: string | null
          created_at: string | null
          cta_bg_color: string | null
          cta_font_size: number | null
          cta_line_1: string | null
          cta_line_2: string | null
          cta_line_3: string | null
          cta_message: string | null
          cta_text: string | null
          cta_text_color: string | null
          description_color: string | null
          description_font_size: number | null
          description_text: string | null
          font_family: string | null
          header_color: string | null
          header_font_size: number | null
          header_text: string | null
          id: string
          image_a_url: string | null
          image_b_url: string | null
          intro_text: string | null
          label_text: string | null
          layer_overrides: Json | null
          layer_style_overrides: Json | null
          layout_type: string
          toggled_fields: Json
          toggled_layout_id: string | null
          toggled_theme_id: string | null
          option_a_label: string | null
          option_b_label: string | null
          result_image_url: string | null
          show_cta: boolean | null
          show_description: boolean | null
          show_header: boolean | null
          show_instagram_handle: boolean | null
          show_logo: boolean | null
          strip_1: string | null
          strip_2: string | null
          strip_3: string | null
          strip_4: string | null
          strip_5: string | null
          strip_6: string | null
          strip_7: string | null
          strip_8: string | null
          updated_at: string | null
        }
        Insert: {
          ai_html?: string | null
          ai_image_url?: string | null
          airdrop_accept_color?: string | null
          airdrop_ignore_color?: string | null
          aspect_ratio?: string
          background_image_url?: string | null
          background_source?: string | null
          background_variants?: Json | null
          brand_logo_url?: string | null
          campaign_id: string
          caption_text?: string | null
          content_text?: string | null
          created_at?: string | null
          cta_bg_color?: string | null
          cta_font_size?: number | null
          cta_line_1?: string | null
          cta_line_2?: string | null
          cta_line_3?: string | null
          cta_message?: string | null
          cta_text?: string | null
          cta_text_color?: string | null
          description_color?: string | null
          description_font_size?: number | null
          description_text?: string | null
          font_family?: string | null
          header_color?: string | null
          header_font_size?: number | null
          header_text?: string | null
          id?: string
          image_a_url?: string | null
          image_b_url?: string | null
          intro_text?: string | null
          label_text?: string | null
          layer_overrides?: Json | null
          layer_style_overrides?: Json | null
          layout_type?: string
          toggled_fields?: Json
          toggled_layout_id?: string | null
          toggled_theme_id?: string | null
          option_a_label?: string | null
          option_b_label?: string | null
          result_image_url?: string | null
          show_cta?: boolean | null
          show_description?: boolean | null
          show_header?: boolean | null
          show_instagram_handle?: boolean | null
          show_logo?: boolean | null
          strip_1?: string | null
          strip_2?: string | null
          strip_3?: string | null
          strip_4?: string | null
          strip_5?: string | null
          strip_6?: string | null
          strip_7?: string | null
          strip_8?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_html?: string | null
          ai_image_url?: string | null
          airdrop_accept_color?: string | null
          airdrop_ignore_color?: string | null
          aspect_ratio?: string
          background_image_url?: string | null
          background_source?: string | null
          background_variants?: Json | null
          brand_logo_url?: string | null
          campaign_id?: string
          caption_text?: string | null
          content_text?: string | null
          created_at?: string | null
          cta_bg_color?: string | null
          cta_font_size?: number | null
          cta_line_1?: string | null
          cta_line_2?: string | null
          cta_line_3?: string | null
          cta_message?: string | null
          cta_text?: string | null
          cta_text_color?: string | null
          description_color?: string | null
          description_font_size?: number | null
          description_text?: string | null
          font_family?: string | null
          header_color?: string | null
          header_font_size?: number | null
          header_text?: string | null
          id?: string
          image_a_url?: string | null
          image_b_url?: string | null
          intro_text?: string | null
          label_text?: string | null
          layer_overrides?: Json | null
          layer_style_overrides?: Json | null
          layout_type?: string
          toggled_fields?: Json
          toggled_layout_id?: string | null
          toggled_theme_id?: string | null
          option_a_label?: string | null
          option_b_label?: string | null
          result_image_url?: string | null
          show_cta?: boolean | null
          show_description?: boolean | null
          show_header?: boolean | null
          show_instagram_handle?: boolean | null
          show_logo?: boolean | null
          strip_1?: string | null
          strip_2?: string | null
          strip_3?: string | null
          strip_4?: string | null
          strip_5?: string | null
          strip_6?: string | null
          strip_7?: string | null
          strip_8?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creatives_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_content: {
        Row: {
          brand_id: string | null
          caption: string
          content_request_id: string | null
          content_text: string | null
          content_type: string | null
          created_at: string | null
          cta: string
          generated_image_url: string | null
          hashtags: string
          headline: string | null
          id: string
          image_prompt: string
          input: Json | null
          meta_data: Json | null
          output: Json | null
          recommended_template_id: string | null
          render_data: Json | null
          subheadline: string | null
          template_id: string | null
          type: string | null
          user_id: string
          workspace_id: string
        }
        Insert: {
          brand_id?: string | null
          caption: string
          content_request_id?: string | null
          content_text?: string | null
          content_type?: string | null
          created_at?: string | null
          cta: string
          generated_image_url?: string | null
          hashtags: string
          headline?: string | null
          id?: string
          image_prompt: string
          input?: Json | null
          meta_data?: Json | null
          output?: Json | null
          recommended_template_id?: string | null
          render_data?: Json | null
          subheadline?: string | null
          template_id?: string | null
          type?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          brand_id?: string | null
          caption?: string
          content_request_id?: string | null
          content_text?: string | null
          content_type?: string | null
          created_at?: string | null
          cta?: string
          generated_image_url?: string | null
          hashtags?: string
          headline?: string | null
          id?: string
          image_prompt?: string
          input?: Json | null
          meta_data?: Json | null
          output?: Json | null
          recommended_template_id?: string | null
          render_data?: Json | null
          subheadline?: string | null
          template_id?: string | null
          type?: string | null
          user_id?: string
          workspace_id?: string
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
      generated_creatives: {
        Row: {
          aspect_ratio: string | null
          background_image_url: string | null
          body_copy: string | null
          created_at: string | null
          cta_text: string | null
          headline: string | null
          id: string
          layout_json: Json
          post_type: string | null
          subheadline: string | null
          updated_at: string | null
          workspace_id: string
        }
        Insert: {
          aspect_ratio?: string | null
          background_image_url?: string | null
          body_copy?: string | null
          created_at?: string | null
          cta_text?: string | null
          headline?: string | null
          id?: string
          layout_json: Json
          post_type?: string | null
          subheadline?: string | null
          updated_at?: string | null
          workspace_id: string
        }
        Update: {
          aspect_ratio?: string | null
          background_image_url?: string | null
          body_copy?: string | null
          created_at?: string | null
          cta_text?: string | null
          headline?: string | null
          id?: string
          layout_json?: Json
          post_type?: string | null
          subheadline?: string | null
          updated_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "generated_creatives_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_images: {
        Row: {
          created_at: string | null
          id: string
          image_url: string | null
          metadata: Json | null
          prompt: string
          provider: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          image_url?: string | null
          metadata?: Json | null
          prompt: string
          provider?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          image_url?: string | null
          metadata?: Json | null
          prompt?: string
          provider?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "generated_images_workspace_id_fkey"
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
          caption: string | null
          content_type: string
          created_at: string | null
          creative_id: string | null
          error_message: string | null
          generated_content_id: string | null
          id: string
          platform: string
          platform_variant: string | null
          resized_image_url: string | null
          scheduled_date: string
          scheduled_time: string
          status: string
          user_id: string
          video_content_id: string | null
          workspace_id: string | null
        }
        Insert: {
          brand_id: string
          caption?: string | null
          content_type: string
          created_at?: string | null
          creative_id?: string | null
          error_message?: string | null
          generated_content_id?: string | null
          id?: string
          platform: string
          platform_variant?: string | null
          resized_image_url?: string | null
          scheduled_date: string
          scheduled_time: string
          status?: string
          user_id: string
          video_content_id?: string | null
          workspace_id?: string | null
        }
        Update: {
          brand_id?: string
          caption?: string | null
          content_type?: string
          created_at?: string | null
          creative_id?: string | null
          error_message?: string | null
          generated_content_id?: string | null
          id?: string
          platform?: string
          platform_variant?: string | null
          resized_image_url?: string | null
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
            foreignKeyName: "scheduled_posts_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "creatives"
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
      segmented_creatives: {
        Row: {
          canvas_height: number | null
          canvas_width: number | null
          created_at: string | null
          id: string
          layers: Json
          original_image_url: string
          original_prompt: string | null
          segmentation_error: string | null
          segmentation_status: string | null
          text_elements: Json | null
          updated_at: string | null
          workspace_id: string
        }
        Insert: {
          canvas_height?: number | null
          canvas_width?: number | null
          created_at?: string | null
          id?: string
          layers?: Json
          original_image_url: string
          original_prompt?: string | null
          segmentation_error?: string | null
          segmentation_status?: string | null
          text_elements?: Json | null
          updated_at?: string | null
          workspace_id: string
        }
        Update: {
          canvas_height?: number | null
          canvas_width?: number | null
          created_at?: string | null
          id?: string
          layers?: Json
          original_image_url?: string
          original_prompt?: string | null
          segmentation_error?: string | null
          segmentation_status?: string | null
          text_elements?: Json | null
          updated_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "segmented_creatives_workspace_id_fkey"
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
      user_subscriptions: {
        Row: {
          account_status: string
          beta_user: boolean
          created_at: string
          current_period_end: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          account_status?: string
          beta_user?: boolean
          created_at?: string
          current_period_end?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_status?: string
          beta_user?: boolean
          created_at?: string
          current_period_end?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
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
          onboarding_completed: boolean
          owner_id: string
          website_url: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          onboarding_completed?: boolean
          owner_id: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          onboarding_completed?: boolean
          owner_id?: string
          website_url?: string | null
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
