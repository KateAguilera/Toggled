// Platform and variant types
export type Platform = 'instagram' | 'facebook' | 'linkedin';

export type VariantType = 'square' | 'portrait' | 'story' | 'link' | 'standard';

export interface PlatformSize {
  width: number;
  height: number;
}

export interface PlatformVariant {
  platform: Platform;
  variantType: VariantType;
  size: PlatformSize;
  label: string;
}

// Platform size configurations
export const PLATFORM_SIZES: Record<Platform, Record<string, PlatformSize>> = {
  instagram: {
    square: { width: 1080, height: 1080 },
    portrait: { width: 1080, height: 1350 },
    story: { width: 1080, height: 1920 }
  },
  facebook: {
    square: { width: 1080, height: 1080 },
    link: { width: 1200, height: 630 }
  },
  linkedin: {
    standard: { width: 1200, height: 627 }
  }
};

// Platform variant options with labels
export const PLATFORM_VARIANTS: Record<Platform, PlatformVariant[]> = {
  instagram: [
    { 
      platform: 'instagram', 
      variantType: 'square', 
      size: PLATFORM_SIZES.instagram.square,
      label: 'Square (1080x1080)'
    },
    { 
      platform: 'instagram', 
      variantType: 'portrait', 
      size: PLATFORM_SIZES.instagram.portrait,
      label: 'Portrait (1080x1350)'
    },
    { 
      platform: 'instagram', 
      variantType: 'story', 
      size: PLATFORM_SIZES.instagram.story,
      label: 'Story (1080x1920)'
    },
  ],
  facebook: [
    { 
      platform: 'facebook', 
      variantType: 'square', 
      size: PLATFORM_SIZES.facebook.square,
      label: 'Square (1080x1080)'
    },
    { 
      platform: 'facebook', 
      variantType: 'link', 
      size: PLATFORM_SIZES.facebook.link,
      label: 'Link Post (1200x630)'
    },
  ],
  linkedin: [
    { 
      platform: 'linkedin', 
      variantType: 'standard', 
      size: PLATFORM_SIZES.linkedin.standard,
      label: 'Standard (1200x627)'
    },
  ],
};

// Creative platform variant from database
export interface CreativePlatformVariant {
  id: string;
  creative_id: string;
  platform: Platform;
  variant_type: VariantType;
  width: number;
  height: number;
  image_url: string;
  created_at: string;
  updated_at: string;
}

// Schedule request
export interface ScheduleRequest {
  creativeId: string;
  platform: Platform;
  variantType: VariantType;
  scheduledDate: string; // ISO date string
  scheduledTime: string; // HH:MM format
}

// Batch schedule request for campaign
export interface ScheduleCampaignRequest {
  campaignId: string;
  platforms: {
    platform: Platform;
    variants: VariantType[];
  }[];
  scheduledDate: string;
  scheduledTime: string;
}

// Resize creative request
export interface ResizeCreativeRequest {
  creativeId: string;
  platform: Platform;
  variantType: VariantType;
}

// Resize creative response
export interface ResizeCreativeResponse {
  success: boolean;
  variant?: CreativePlatformVariant;
  error?: string;
}

// Schedule response
export interface ScheduleResponse {
  success: boolean;
  scheduledPostId?: string;
  error?: string;
}

// OAuth integration status
export interface IntegrationStatus {
  platform: Platform;
  connected: boolean;
  username?: string;
  expiresAt?: string;
}



