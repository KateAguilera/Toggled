/**
 * Campaign Preset Definitions
 * 
 * Preset campaigns are template-based campaigns with predefined structures
 * that get personalized with brand DNA during generation.
 */

export interface PresetCreative {
  layout_type: string; // Links to a template ID in creativeTemplates.ts
  role: 'teaser' | 'offer' | 'reminder';
  defaultHeader: string;
  defaultDescription: string;
  defaultCta: string;
  defaultContent?: string; // NEW: For content_text field (grid cells, etc.)
}

export interface CampaignPreset {
  id: string;
  title: string;
  description: string;
  category: string;
  creatives: PresetCreative[];
  templatesVersion?: 'v1' | 'v2'; // Optional template version flag
}

export const CAMPAIGN_PRESETS: Record<string, CampaignPreset> = {
  'valentines_glow': {
    id: 'valentines_glow',
    title: "Valentine's Glow",
    description: "Three-post Valentine's Day mini campaign for beauty and wellness brands.",
    category: "seasonal",
    creatives: [
      // Creative 1: Love Mode Card (Toggle Switch)
      {
        layout_type: 'valentines_lovemode_card',
        role: 'teaser',
        defaultHeader: "Love mode:",
        defaultDescription: "",
        defaultCta: "on",
        defaultContent: "",
      },
      
      // Creative 2: Sale Promo
      {
        layout_type: 'valentines_offer_special_grid',
        role: 'offer',
        defaultHeader: "40% OFF EVERYTHING",
        defaultDescription: "",
        defaultCta: "Shop Now",
        defaultContent: "+ FREE SHIPPING",
      },
      
      // Creative 3: Scattered Sale
      {
        layout_type: 'valentines_scattered_sale',
        role: 'reminder',
        defaultHeader: "20% OFF",
        defaultDescription: "",
        defaultCta: "Shop now",
        defaultContent: "",
      },
    ]
  },
  
  'monthly_reset': {
    id: 'monthly_reset',
    title: "Monthly Reset",
    description: "Six-post campaign for service businesses to showcase offerings and create urgency.",
    category: "evergreen",
    creatives: [
      // Creative 1: Take What You Need (Service Showcase)
      {
        layout_type: 'monthly_reset_take_what_you_need',
        role: 'teaser',
        defaultHeader: "take what you need",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "",
      },
      
      // Creative 2: Running On Fumes (Problem Awareness)
      {
        layout_type: 'monthly_reset_running_on_fumes',
        role: 'teaser',
        defaultHeader: "RUNNING ON FUMES?",
        defaultDescription: "",
        defaultCta: "IT'S TIME FOR A RESET.",
        defaultContent: "",
      },
      
      // Creative 3: Pick Your Vibe (Engagement/Poll)
      {
        layout_type: 'monthly_reset_pick_your_vibe',
        role: 'offer',
        defaultHeader: "PICK YOUR VIBE",
        defaultDescription: "",
        defaultCta: "VOTE IN THE COMMENTS 👇",
        defaultContent: "",
      },
      
      // Creative 4: Fresh Feeling (Social Proof)
      {
        layout_type: 'monthly_reset_fresh_feeling',
        role: 'offer',
        defaultHeader: "THAT FRESH",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "✨ CLIENT LOVE ✨",
      },
      
      // Creative 5: Time Is Ticking (Urgency/CTA)
      {
        layout_type: 'monthly_reset_time_is_ticking',
        role: 'reminder',
        defaultHeader: "TIME IS",
        defaultDescription: "",
        defaultCta: "BOOK NOW",
        defaultContent: "",
      },
      
      // Creative 6: Last Call Availability Card (Availability Showcase)
      {
        layout_type: 'last_call_availability_card',
        role: 'reminder',
        defaultHeader: "LAST CALL ",
        defaultDescription: "For This Month ",
        defaultCta: "Don't Wait!",
        defaultContent: "",
      },
    ]
  },
  
  'last_call_availability': {
    id: 'last_call_availability',
    title: "Last Call Availability",
    description: "V2 template for availability scheduling with urgency messaging.",
    category: "evergreen",
    templatesVersion: 'v2',
    creatives: [
      {
        layout_type: 'last_call_availability_card',
        role: 'reminder',
        defaultHeader: "LAST CALL ",
        defaultDescription: "For This Month ",
        defaultCta: "Don't Wait!",
        defaultContent: "",
      },
    ]
  },

  'airdrop_reveal': {
    id: 'airdrop_reveal',
    title: "AirDrop Reveal",
    description: "Single-post notification-style reveal perfect for before/after, client showcases, or special announcements.",
    category: "evergreen",
    creatives: [
      {
        layout_type: 'airdrop_notification',
        role: 'teaser',
        defaultHeader: "New Look Alert",
        defaultDescription: "Your transformation is ready to view",
        defaultCta: "",
        defaultContent: "",
      },
    ],
    templatesVersion: 'v2',
  }
};

/**
 * Get all available presets
 */
export function getAllPresets(): CampaignPreset[] {
  return Object.values(CAMPAIGN_PRESETS);
}

/**
 * Get preset by ID
 */
export function getPresetById(id: string): CampaignPreset | null {
  return CAMPAIGN_PRESETS[id] || null;
}

/**
 * Get campaign preset by ID (alias for consistency with backend)
 */
export function getCampaignPresetById(id: string): CampaignPreset | undefined {
  return CAMPAIGN_PRESETS[id];
}

