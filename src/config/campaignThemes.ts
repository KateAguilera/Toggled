/**
 * Campaign Theme Definitions
 *
 * A "theme" is a reusable campaign concept that references generic layout
 * templates and adds its own AI prompt, default text, optional icons, and
 * color overrides.  Layouts are decoupled — the same JSON layout can be
 * used by many different themes.
 *
 * Image source: brand DNA images (brand_settings.brand_images) are
 * automatically picked at generation time by the edge function.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CampaignThemeCreative {
  /** ID of a generic layout template (must exist in creativeTemplates.ts) */
  layoutId: string;
  /** Role of this creative within the campaign */
  role: 'teaser' | 'offer' | 'reminder' | 'hero' | 'closer';
  /** Fallback header text (used if AI generation is skipped) */
  defaultHeader: string;
  /** Fallback sub-heading text */
  defaultDescription: string;
  /** Optional static icon PNG URLs to overlay on the creative */
  iconUrls?: string[];
  /** Optional gradient override for the overlay shape layer */
  gradientOverride?: string;
}

export interface CampaignTheme {
  id: string;
  title: string;
  description: string;
  category: 'seasonal' | 'evergreen' | 'promotional';
  /**
   * Prompt template sent to OpenAI for copy generation.
   * Placeholders:  {{brand_name}}, {{tone_of_voice}}, {{audience}},
   *                {{offer_details}}
   */
  aiPrompt: string;
  /** Which layouts this campaign uses, in order */
  creatives: CampaignThemeCreative[];
  /** Optional default color overrides (brand colours used when absent) */
  defaultColors?: {
    headerColor?: string;
    descriptionColor?: string;
    gradientColors?: [string, string];
  };
}

// ---------------------------------------------------------------------------
// Theme Registry
// ---------------------------------------------------------------------------

export const campaignThemes: Record<string, CampaignTheme> = {

  // ===================================================================
  // TEST THEME: Business Essentials
  // A general-purpose 3-post campaign showcasing the brand using images
  // scraped from the brand's own website.
  // ===================================================================
  'business_essentials': {
    id: 'business_essentials',
    title: 'Business Essentials',
    description: 'A versatile 3-post campaign that showcases your brand using your own images. Perfect for introductions, service highlights, and engagement.',
    category: 'evergreen',
    aiPrompt: `You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}

Write 3 short social media posts for an Instagram campaign.
For each post return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line).
Post 1 role = hero (introduce the brand).
Post 2 role = offer (highlight a service or product).
Post 3 role = closer (call to action / engagement).

Return ONLY a JSON array of 3 objects.`,
    creatives: [
      {
        layoutId: 'generic_single_image',
        role: 'hero',
        defaultHeader: 'Welcome to Our World',
        defaultDescription: 'Discover what makes us different.',
      },
      {
        layoutId: 'generic_side_by_side',
        role: 'offer',
        defaultHeader: 'See What We Offer',
        defaultDescription: 'Quality you can trust, every time.',
      },
      {
        layoutId: 'bold_text_only',
        role: 'closer',
        defaultHeader: 'Let\'s Connect',
        defaultDescription: 'Follow us for more inspiration.',
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getThemeById(themeId: string): CampaignTheme | null {
  return campaignThemes[themeId] || null;
}

export function getAllThemes(): CampaignTheme[] {
  return Object.values(campaignThemes);
}

export function getThemesByCategory(category: CampaignTheme['category']): CampaignTheme[] {
  return Object.values(campaignThemes).filter(t => t.category === category);
}
