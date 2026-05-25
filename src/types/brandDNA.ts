export interface BrandSettings {
  // Core fields (canonical)
  id: string | null;
  workspace_id: string;
  brand_name: string;
  logo_url: string | null;
  tone_of_voice: string | null;
  colours: string[];
  values: string[];
  summary: string | null;
  primary_colour: string | null;
  secondary_colour: string | null;
  audience: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  
  // Additional fields (may be stored in DB or computed)
  content_examples?: string[] | null;
  example_images?: string[] | null;
  font_family?: string | null;
  brand_vibe?: string | null;
  industry?: string | null;
  business_name?: string | null;
  instagram_handle?: string | null;
  location?: string | null;
  /** V1 template family: cool-girl | editorial-minimal | bold-promo */
  layout_family?: string | null;
}

// Legacy type alias for backwards compatibility
export type BrandDNA = BrandSettings;

export interface AIGenerationRequest {
  brandSettings: BrandSettings;
  prompt: string;
  type: 'content' | 'image' | 'enhancement' | 'template';
  templateId?: string;
  contentType?: string;
  workspaceId?: string;
  userId?: string;
  additionalContext?: Record<string, any>;
}

export interface AIGenerationResponse {
  success: boolean;
  data?: any;
  error?: string;
  contentId?: string;
  videoContentId?: string;
  imageUrl?: string;
  suggestions?: any[];
}
