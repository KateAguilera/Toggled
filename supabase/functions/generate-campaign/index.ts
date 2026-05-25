import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import * as Mustache from 'https://esm.sh/mustache@4.2.0';
import { validateUUID, requireActiveSubscription } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { normalizeColoursArray } from '../_shared/brand-style-utils.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import {
  createCampaignImagePickState,
  getPreferredTagsForCampaign,
  isExcludedFromPhotoPool,
  pickImageForSlot,
  selectPhotosForCampaign,
  type CampaignImagePickState,
} from '../_shared/select-photos-for-campaign.ts';
import type { Json } from '../_shared/image-tag-resolution.ts';
import {
  augmentBrandAssetsWithPlaceholders,
  alignLegacyImageTagsToCount,
  effectiveTagsForImageIndex,
  normalizeCreativePreferredTag,
} from '../_shared/image-tag-resolution.ts';
import { ctaTextColorForBackground } from '../_shared/color-contrast.ts';
import { parseToggledLayoutType, coerceLegacyCampaignLayoutTypeToToggled } from '../_shared/toggled-deno-helpers.ts';
import { mergeToggledFieldsFromCreative, renderToggledCreativeDbRow } from '../_dist/toggled-ssr.mjs';

const corsHeaders = getCorsHeaders();

function layoutFamilyToToggledThemeId(family: string | null | undefined): string | null {
  const map: Record<string, string> = {
    'editorial-minimal': 'studio-minimal',
    'cool-girl': 'downtown-muse',
    'bold-promo': 'night-luxe',
  };
  return (family && map[family]) ? map[family]! : null;
}

function applyToggledThemeOverride(layoutType: string, themeId: string | null): string {
  if (!themeId || !layoutType.startsWith('toggled:')) return layoutType;
  const parts = layoutType.split(':');
  if (parts.length !== 3) return layoutType;
  return `toggled:${parts[1]}:${themeId}`;
}

function renderPromptTemplate(template: string, view: Record<string, unknown>): string {
  const mustacheAny = Mustache as unknown as {
    render: (tpl: string, v: Record<string, unknown>) => string;
    escape?: (value: string) => string;
  };

  // Prompts are plain text, not HTML. Avoid HTML entity escaping.
  const previousEscape = mustacheAny.escape;
  mustacheAny.escape = (value: string) => value;
  try {
    return mustacheAny.render(template, view);
  } finally {
    mustacheAny.escape = previousEscape;
  }
}

// Industry-specific defaults for v2 campaigns
// Matches src/config/industryConfigs.ts
const INDUSTRY_CONFIGS: Record<string, any> = {
  hair_salon: {
    id: 'hair_salon',
    name: 'Hair Salon / Stylist',
    textDefaults: {
      heading_1: 'Hair that turns heads',
      heading_2: 'New look, new you',
      cta: 'Book your chair',
      body: 'Expert cuts, colors, and styling for every occasion.',
    },
    iconDefaults: { icon_main: 'scissors' },
    imageDefaults: { image_main: 'stock/hair_salon_01.jpg' },
  },
  spa: {
    id: 'spa',
    name: 'Spa / Wellness',
    textDefaults: {
      heading_1: 'Relax, reset, renew',
      heading_2: 'Your sanctuary awaits',
      cta: 'Book your treatment',
      body: 'Escape the everyday with our rejuvenating treatments.',
    },
    iconDefaults: { icon_main: 'lotus' },
    imageDefaults: { image_main: 'stock/spa_01.jpg' },
  },
  nail_tech: {
    id: 'nail_tech',
    name: 'Nail Technician',
    textDefaults: {
      heading_1: 'Nails that glow all week',
      heading_2: 'Flawless finish, every time',
      cta: 'Book your slot',
      body: 'From classic manicures to custom nail art.',
    },
    iconDefaults: { icon_main: 'nail_polish' },
    imageDefaults: { image_main: 'stock/nails_01.jpg' },
  },
  fitness: {
    id: 'fitness',
    name: 'Fitness / Personal Training',
    textDefaults: {
      heading_1: 'Your goals, our plan',
      heading_2: 'Stronger every session',
      cta: 'Start your journey',
      body: 'Personalized training programs for every fitness level.',
    },
    iconDefaults: { icon_main: 'dumbbell' },
    imageDefaults: { image_main: 'stock/fitness_01.jpg' },
  },
  massage: {
    id: 'massage',
    name: 'Massage Therapy',
    textDefaults: {
      heading_1: 'Melt the stress away',
      heading_2: 'Feel the difference',
      cta: 'Book your session',
      body: 'Therapeutic massage tailored to your needs.',
    },
    iconDefaults: { icon_main: 'hands' },
    imageDefaults: { image_main: 'stock/massage_01.jpg' },
  },
  beauty: {
    id: 'beauty',
    name: 'Beauty / Makeup Artist',
    textDefaults: {
      heading_1: 'Glow like never before',
      heading_2: 'Your best look yet',
      cta: 'Book your appointment',
      body: 'Professional makeup artistry for any occasion.',
    },
    iconDefaults: { icon_main: 'makeup_brush' },
    imageDefaults: { image_main: 'stock/beauty_01.jpg' },
  },
};

// Hardcoded preset definitions (matching frontend)
const CAMPAIGN_PRESETS: Record<string, any> = {
  'valentines_glow': {
    id: 'valentines_glow',
    title: "Valentine's Glow",
    description: "Three-post Valentine's Day mini campaign for beauty and wellness brands.",
    category: "seasonal",
    creatives: [
      {
        layout_type: 'valentines_lovemode_card',
        role: 'teaser',
        defaultHeader: "Love mode:",
        defaultDescription: "",
        defaultCta: "on",
        defaultContent: "",
      },
      {
        layout_type: 'valentines_offer_special_grid',
        role: 'offer',
        defaultHeader: "40% OFF EVERYTHING",
        defaultDescription: "",
        defaultCta: "Shop Now",
        defaultContent: "+ FREE SHIPPING",
      },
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
      {
        layout_type: 'monthly_reset_take_what_you_need',
        role: 'teaser',
        defaultHeader: "take what you need",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_running_on_fumes',
        role: 'teaser',
        defaultHeader: "RUNNING ON FUMES?",
        defaultDescription: "",
        defaultCta: "IT'S TIME FOR A RESET.",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_pick_your_vibe',
        role: 'offer',
        defaultHeader: "PICK YOUR VIBE",
        defaultDescription: "",
        defaultCta: "VOTE IN THE COMMENTS 👇",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_fresh_feeling',
        role: 'offer',
        defaultHeader: "THAT FRESH",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "✨ CLIENT LOVE ✨",
      },
      {
        layout_type: 'monthly_reset_time_is_ticking',
        role: 'reminder',
        defaultHeader: "TIME IS",
        defaultDescription: "",
        defaultCta: "BOOK NOW",
        defaultContent: "",
      },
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
    ]
  },

  // Themed campaign — uses generic reusable layouts + brand DNA images
  'business_essentials': {
    id: 'business_essentials',
    title: "Business Essentials",
    description: "A versatile 3-post campaign that showcases your brand using your own website images.",
    category: "evergreen",
    themeId: 'business_essentials',
    creatives: [
      {
        layout_type: 'generic_single_image',
        role: 'teaser',
        defaultHeader: "Welcome to Our World",
        defaultDescription: "Discover what makes us different.",
        defaultCta: "",
        defaultContent: "",
      },
      {
        layout_type: 'generic_side_by_side',
        role: 'offer',
        defaultHeader: "See What We Offer",
        defaultDescription: "Quality you can trust, every time.",
        defaultCta: "",
        defaultContent: "",
      },
      {
        layout_type: 'bold_text_only',
        role: 'reminder',
        defaultHeader: "Let's Connect",
        defaultDescription: "Follow us for more inspiration.",
        defaultCta: "",
        defaultContent: "",
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// Campaign Theme definitions (mirrors src/config/campaignThemes.ts)
// ---------------------------------------------------------------------------
const CAMPAIGN_THEMES: Record<string, any> = {
  'business_essentials': {
    id: 'business_essentials',
    title: 'Business Essentials',
    aiPrompt: `You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{offer_details}}

Write 3 short social media posts for an Instagram campaign.
For each post return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line).
Post 1 role = hero (introduce the brand).
Post 2 role = offer (highlight a service or product).
Post 3 role = closer (call to action / engagement).

Return ONLY a JSON array of 3 objects, no markdown fences.`,
    creatives: [
      { layoutId: 'generic_single_image', role: 'hero', defaultHeader: 'Welcome to Our World', defaultDescription: 'Discover what makes us different.' },
      { layoutId: 'generic_side_by_side', role: 'offer', defaultHeader: 'See What We Offer', defaultDescription: 'Quality you can trust, every time.' },
      { layoutId: 'bold_text_only', role: 'closer', defaultHeader: "Let's Connect", defaultDescription: 'Follow us for more inspiration.' },
    ],
  },
};

/**
 * Normalise DB/JSON image fields to URL strings (text[], jsonb, CSV string, `{ url }` rows).
 */
function normalizeImageUrlArray(raw: unknown): string[] {
  if (raw == null) return [];
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return [];
    if (t.startsWith('[')) {
      try {
        return normalizeImageUrlArray(JSON.parse(t) as unknown);
      } catch {
        // fall through
      }
    }
    return t.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  }
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim());
      continue;
    }
    if (item && typeof item === 'object' && item !== null && 'url' in item) {
      const u = (item as { url: unknown }).url;
      if (typeof u === 'string' && u.trim()) out.push(u.trim());
    }
  }
  return out;
}

/**
 * Resolve brand images by concatenating ALL available sources.
 * Photos from website scraping are prioritised first (most likely to be
 * actual photos rather than logos / icons), then brand_settings images.
 *
 * Source order:
 *   1. brand_assets.images           (text[] — scraped website photos; tagged in brand_assets.image_tags)
 *   2. brand_dna.brand_images        (text[])
 *   3. brand_dna.example_images      (text[])
 *   4. brand_settings.brand_images   (jsonb)
 *   5. brand_settings.example_images (text[])
 *
 * Campaign image tagging for presets uses (1) from the DB row queried by workspace_id in the
 * handler — not client-provided brandSettings and not brand_settings.brand_images alone.
 *
 * After concatenation:
 *   - The brand logo URL (brand_settings.logo_url) is removed.
 *   - URLs that look like logos/icons/favicons are filtered out so they
 *     don't end up as full-bleed background photos.
 *
 * Returns a de-duplicated array of URL strings.
 */
function resolveBrandImages(brandSettings: any, brandAssets?: any, brandDna?: any): string[] {
  const images: string[] = [];

  // 1) brand_assets.images — scraped website photos (highest quality)
  images.push(...normalizeImageUrlArray(brandAssets?.images));

  // 2) brand_dna.brand_images
  images.push(...normalizeImageUrlArray(brandDna?.brand_images));

  // 3) brand_dna.example_images
  images.push(...normalizeImageUrlArray(brandDna?.example_images));

  // 4) brand_settings.brand_images (jsonb / legacy string)
  images.push(...normalizeImageUrlArray(brandSettings?.brand_images));

  // 5) brand_settings.example_images (text[])
  images.push(...normalizeImageUrlArray(brandSettings?.example_images));

  // De-duplicate while preserving order
  let unique = [...new Set(images)];

  // Remove the brand logo URL — it's used separately for the logo overlay
  const logoUrl = brandSettings.logo_url;
  if (logoUrl) {
    unique = unique.filter(url => url !== logoUrl);
  }

  // Filter out URLs that are clearly logos / icons / favicons / emojis / sprites
  // Check both the filename AND the full path for these patterns.
  const nonPhotoPatterns = /logo|favicon|icon|apple-touch|emoji|sprite|badge|avatar/i;
  // File extensions that are never photos
  const nonPhotoExtensions = /\.(svg|gif|ico)(\?|$)/i;
  // Tiny-image markers (retina icon sprites like @2x in non-photo contexts)
  const tinyImageDomains = /slack-edge\.com|twemoji|cdnjs\.cloudflare\.com\/ajax\/libs/i;

  unique = unique.filter(url => {
    // Check the full URL path for non-photo patterns
    if (nonPhotoPatterns.test(url)) return false;
    // Check for non-photo file extensions
    if (nonPhotoExtensions.test(url)) return false;
    // Check for known non-photo CDN domains
    if (tinyImageDomains.test(url)) return false;
    return true;
  });

  // Prefer images that look like actual photos (JPG/JPEG first, then others)
  const jpgImages = unique.filter(url => /\.(jpe?g)/i.test(url));
  const otherImages = unique.filter(url => !/\.(jpe?g)/i.test(url));
  const sorted = [...jpgImages, ...otherImages];

  console.log(`[resolveBrandImages] ${images.length} raw → ${unique.length} after filter → ${sorted.length} sorted (${jpgImages.length} jpg, ${otherImages.length} other)`);

  return sorted;
}

/** Tags for asset URLs + defaults for URLs only seen in merged pool (e.g. DNA). */
function buildUrlToTagsForPool(
  validAssetImages: string[],
  imageTags: string[] | undefined,
  imageTagsV2Raw: Json | undefined,
  poolUrls: string[],
): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (let i = 0; i < validAssetImages.length; i++) {
    const url = validAssetImages[i];
    if (typeof url !== 'string' || !url) continue;
    m.set(url, effectiveTagsForImageIndex(i, imageTags, imageTagsV2Raw ?? null));
  }
  const fallback = ['hand_lifestyle', 'minimal'];
  for (const url of poolUrls) {
    if (!m.has(url)) m.set(url, fallback);
  }
  return m;
}

function parseCreativePreferredTags(template: Record<string, unknown>): string[] | null {
  const raw = template.preferred_tags;
  if (!Array.isArray(raw)) return null;
  const expanded: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    expanded.push(...normalizeCreativePreferredTag(item));
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of expanded) {
    const x = t.toLowerCase().trim();
    if (!x || seen.has(x)) continue;
    seen.add(x);
    out.push(x);
  }
  return out.length > 0 ? out : null;
}

/** When 1 or 2, drives image assignment without layout_type slug matching. */
function parseImageSlotsFromCreative(template: Record<string, unknown>): 1 | 2 | null {
  const raw = template.image_slots;
  if (raw === 1 || raw === 2) return raw;
  return null;
}

/** TEMPORARY: verbose image-assignment debugging for Supabase Edge logs. */
function debugSerializePickState(state: CampaignImagePickState): Record<string, unknown> {
  const entries = [...state.lastUsedStep.entries()].sort((a, b) => a[1] - b[1]);
  return {
    step: state.step,
    usedInCampaignSize: state.usedInCampaign.size,
    usedInCampaignUrls: [...state.usedInCampaign],
    lastUsedStepByUrl: Object.fromEntries(entries),
  };
}

/**
 * Assign layout image URLs using per-creative tag order + LRU when the pool is exhausted.
 * If `imageSlots` is 1 or 2 (creative JSON `image_slots`), uses that count and ignores `layout_type`.
 * Otherwise uses legacy `layout_type` slug / branch matching.
 *
 * @param assignmentDebugLabel If set, logs each slot pick and pickState (TEMPORARY verbose debugging).
 */
function assignImagesToLayoutWithPolicy(
  layoutType: string,
  pool: string[],
  urlToTags: Map<string, string[]>,
  preferredTags: string[],
  state: CampaignImagePickState,
  assignmentDebugLabel?: string,
  imageSlots?: 1 | 2 | null,
): { background_image_url: string | null; image_a_url: string | null; image_b_url: string | null } {
  const pick = (exclude: Set<string>, slotLabel: string) => {
    const url = pickImageForSlot(pool, urlToTags, preferredTags, state, exclude);
    if (assignmentDebugLabel) {
      console.log(
        '[generate-campaign][VERBOSE] slot pick',
        JSON.stringify({
          label: assignmentDebugLabel,
          slot: slotLabel,
          pickedUrl: url,
          pickStateAfterSlot: debugSerializePickState(state),
        }),
      );
    }
    return url;
  };

  if (imageSlots === 1) {
    const u = pick(new Set(), 'image_slots_1_background');
    return { background_image_url: u, image_a_url: null, image_b_url: null };
  }
  if (imageSlots === 2) {
    const exclude = new Set<string>();
    const a = pick(exclude, 'image_slots_2_a');
    if (a) exclude.add(a);
    const b = pick(exclude, 'image_slots_2_b');
    return { background_image_url: null, image_a_url: a, image_b_url: b };
  }

  const toggledSpec = parseToggledLayoutType(layoutType);
  if (toggledSpec) {
    if (toggledSpec.layout === 'grid') {
      const exclude = new Set<string>();
      const a = pick(exclude, 'toggled_grid_a');
      if (!a) return { background_image_url: null, image_a_url: null, image_b_url: null };
      exclude.add(a);
      const b = pick(exclude, 'toggled_grid_b');
      if (b) exclude.add(b);
      const c = pick(exclude, 'toggled_grid_c_background');
      return {
        background_image_url: c ?? a,
        image_a_url: a,
        image_b_url: b ?? a,
      };
    }
    if (toggledSpec.layout === 'split') {
      const exclude = new Set<string>();
      const a = pick(exclude, 'toggled_split_a');
      if (a) exclude.add(a);
      const b = pick(exclude, 'toggled_split_b');
      return { background_image_url: null, image_a_url: a, image_b_url: b };
    }
    const u = pick(new Set(), 'toggled_single_hero');
    return { background_image_url: u, image_a_url: null, image_b_url: null };
  }

  // split_colour_panel deprecated; treat as full_bleed_image
  if (
    layoutType === 'generic_single_image' || layoutType === 'editorial_single_image' ||
    layoutType === 'centered_single_image' || layoutType === 'full_bleed_image' ||
    layoutType === 'split_colour_panel' || layoutType === 'promo_card' || layoutType === 'quote_card'
  ) {
    const u = pick(new Set(), 'background_or_single');
    return { background_image_url: u, image_a_url: null, image_b_url: null };
  }

  if (layoutType === 'generic_side_by_side' || layoutType === 'generic_stacked') {
    const exclude = new Set<string>();
    const a = pick(exclude, 'image_a');
    if (a) exclude.add(a);
    const b = pick(exclude, 'image_b');
    return { background_image_url: null, image_a_url: a, image_b_url: b };
  }

  // Before/After: two distinct URLs when possible; if only one image in pool, second slot empty
  if (layoutType === 'before_after') {
    const a = pick(new Set(), 'before_image_a');
    if (!a) return { background_image_url: null, image_a_url: null, image_b_url: null };
    if (pool.length < 2) {
      return { background_image_url: null, image_a_url: a, image_b_url: null };
    }
    const b = pick(new Set([a]), 'before_image_b');
    return { background_image_url: null, image_a_url: a, image_b_url: b };
  }

  if (layoutType === 'three_image_grid') {
    const exclude = new Set<string>();
    const a = pick(exclude, 'grid_a');
    if (!a) return { background_image_url: null, image_a_url: null, image_b_url: null };
    exclude.add(a);
    const b = pick(exclude, 'grid_b');
    if (b) exclude.add(b);
    const c = pick(exclude, 'grid_c_background');
    return {
      background_image_url: c ?? a,
      image_a_url: a,
      image_b_url: b ?? a,
    };
  }

  if (assignmentDebugLabel) {
    console.warn(
      '[generate-campaign][VERBOSE] assignImagesToLayoutWithPolicy: no layout branch matched — no picks, pickState unchanged.',
      JSON.stringify({
        label: assignmentDebugLabel,
        layoutTypeLength: layoutType.length,
        layoutTypePreview: layoutType.length > 160 ? `${layoutType.slice(0, 160)}…` : layoutType,
      }),
    );
  }
  return { background_image_url: null, image_a_url: null, image_b_url: null };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    // Auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Service role client for DB operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    await requireActiveSubscription(supabase, user.id);

    const body = await req.json();
    const workspaceId = body?.workspaceId;
    const type = body?.type || 'preset';
    const presetId = typeof body?.presetId === 'string' ? body.presetId.trim().slice(0, 100) : undefined;
    const offerDetails = typeof body?.offerDetails === 'string' ? body.offerDetails.trim().slice(0, 500) : '';
    const industry = typeof body?.industry === 'string' ? body.industry.trim().slice(0, 50) : 'general';
    const templatesVersion = body?.templatesVersion === 'v2' ? 'v2' : 'v1';

    console.log('[generate-campaign] Request:', { workspaceId, type, presetId, offerDetails, industry, templatesVersion });

    if (!workspaceId) throw new Error('workspaceId is required');
    validateUUID(workspaceId, 'workspaceId');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

    // MVP: Only support preset mode
    if (type !== 'preset') {
      throw new Error('Only preset campaigns are supported in this version');
    }
    
    if (!presetId) throw new Error('presetId is required for preset campaigns');

    // Fetch brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError || !brandSettings) {
      throw new Error('Brand settings not found for workspace');
    }

    console.log('[generate-campaign] Brand settings loaded:', brandSettings.brand_name);

    const { data: brandVoiceRow } = await supabase
      .from('brand_voice')
      .select('tone, audience')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    const coalesceCampaignText = (...vals: unknown[]) => {
      for (const v of vals) {
        if (typeof v === 'string' && v.trim()) return v.trim();
      }
      return '';
    };

    const campaignToneOfVoice =
      coalesceCampaignText(
        brandSettings.tone_of_voice,
        brandSettings.brand_vibe,
        brandVoiceRow?.tone,
        brandSettings.tone,
      ) || 'professional and friendly';

    const campaignAudience =
      coalesceCampaignText(brandSettings.audience, brandVoiceRow?.audience) || 'general audience';

    const campaignContentExamples = Array.isArray((brandSettings as { content_examples?: unknown }).content_examples)
      ? ((brandSettings as { content_examples: unknown[] }).content_examples).filter(
        (x: unknown) => typeof x === 'string' && String(x).trim(),
      ) as string[]
      : [];
    const campaignExamplesSection =
      campaignContentExamples.length > 0
        ? `\n\nExamples of the brand's best content:\n${campaignContentExamples
            .map((ex, i) => `${i + 1}. "${ex}"`)
            .join('\n')}`
        : '';

    const campaignBrandVoiceAppendix = `\n\nAuthoritative brand context (always follow for on-image copy):\nTone of voice: ${campaignToneOfVoice}\nTarget audience: ${campaignAudience}\nBrand summary: ${String(brandSettings.summary || 'N/A').trim()}${campaignExamplesSection}`;

    // Fetch brand assets (scraped website images) as an additional image source
    const { data: brandAssets, error: brandAssetsError } = await supabase
      .from('brand_assets')
      .select('images, image_tags, image_tags_v2')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandAssetsError) {
      console.warn('[generate-campaign] brand_assets query failed:', brandAssetsError.message);
    } else {
      console.log(
        `[generate-campaign] brand_assets loaded — images: ${Array.isArray(brandAssets?.images) ? brandAssets.images.length : 'null'}, tags: ${Array.isArray((brandAssets as { image_tags?: unknown })?.image_tags) ? (brandAssets as { image_tags: unknown[] }).image_tags.length : 'null'}`,
      );
    }

    // Fetch brand DNA (scraped website images from brand setup)
    const { data: brandDna, error: brandDnaError } = await supabase
      .from('brand_dna')
      .select('brand_images, example_images')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandDnaError) {
      console.warn('[generate-campaign] brand_dna query failed:', brandDnaError.message);
    } else {
      console.log(`[generate-campaign] brand_dna loaded — brand_images: ${Array.isArray(brandDna?.brand_images) ? brandDna.brand_images.length : 'null'}, example_images: ${Array.isArray(brandDna?.example_images) ? brandDna.example_images.length : 'null'}`);
    }

    // -------------------------------------------------------------------
    // Load campaign definition from Supabase (campaign_definitions) first
    // -------------------------------------------------------------------
    let dbDefinition: any | null = null;
    let dbDefinitionPrompt: string | null = null;

    try {
      const { data: definition, error: definitionError } = await supabase
        .from('campaign_definitions')
        .select('id, title, description, category, creatives, ai_prompt, creative_direction')
        .eq('id', presetId)
        .maybeSingle();

      if (definitionError) {
        console.warn('[generate-campaign] campaign_definitions query failed:', definitionError.message);
      }

      if (definition) {
        dbDefinition = definition;
        dbDefinitionPrompt = typeof definition.ai_prompt === 'string' ? definition.ai_prompt : null;
        console.log('[generate-campaign] Loaded campaign definition from DB:', definition.id);
      } else {
        console.log('[generate-campaign] No campaign_definitions row found for id:', presetId);
      }
    } catch (defErr: unknown) {
      const msg = defErr instanceof Error ? defErr.message : 'Unknown definition error';
      console.warn('[generate-campaign] Error loading campaign definition, falling back to hardcoded presets:', msg);
    }

    // -------------------------------------------------------------------
    // Resolve preset (hardcoded) and merge with DB definition when present
    // -------------------------------------------------------------------
    const hardcodedPreset = CAMPAIGN_PRESETS[presetId];

    if (!hardcodedPreset && !dbDefinition) {
      throw new Error('Preset not found');
    }

    // Base preset comes from hardcoded config (for now), but DB can override
    // metadata and creatives.
    const preset = {
      id: dbDefinition?.id ?? hardcodedPreset?.id ?? presetId,
      title: dbDefinition?.title ?? hardcodedPreset?.title ?? 'Campaign',
      description: dbDefinition?.description ?? hardcodedPreset?.description ?? '',
      category: dbDefinition?.category ?? hardcodedPreset?.category ?? 'evergreen',
      creatives: Array.isArray(dbDefinition?.creatives)
        ? dbDefinition.creatives
        : (hardcodedPreset?.creatives ?? []),
      // Preserve existing themeId flag so legacy flow still works when needed
      themeId: hardcodedPreset?.themeId,
    };

    const trimmedCreativeDirection =
      typeof dbDefinition?.creative_direction === 'string'
        ? dbDefinition.creative_direction.trim()
        : '';
    const creativeDirection = trimmedCreativeDirection.length > 0 ? trimmedCreativeDirection : null;

    console.log('[generate-campaign] Using effective preset:', preset.title);

    // Build campaign prompt for social_copy (separate from AI on-image copy)
    const campaignPrompt = offerDetails 
      ? `preset:${presetId} | offer: ${offerDetails}`
      : `preset:${presetId}`;

    const rawBrandLabel =
      (typeof brandSettings.brand_name === 'string' ? brandSettings.brand_name.trim() : '') ||
      (typeof brandSettings.business_name === 'string' ? brandSettings.business_name.trim() : '');
    const instagramHashtag = (rawBrandLabel || 'brand').toLowerCase().replace(/\s+/g, '');

    // Generate initial social copy for each platform
    // This separates social captions from on-image creative text
    const socialCopy = [
      {
        id: crypto.randomUUID(),
        platform: 'instagram',
        variant: 'short',
        text: offerDetails 
          ? `${offerDetails} 💫\n\n${preset.description}\n\n#sale #offer`
          : `${preset.description}\n\n#${instagramHashtag}`,
      },
      {
        id: crypto.randomUUID(),
        platform: 'facebook',
        variant: 'long',
        text: offerDetails
          ? `🎉 ${offerDetails}\n\n${preset.description}\n\nCheck out our latest campaign!`
          : `${preset.description}\n\nVisit us to learn more!`,
      },
    ];

    // Create campaign record with social copy, industry, and templates version
    const campaignInsert: any = {
      workspace_id: workspaceId,
      title: preset.title,
      description: preset.description,
      prompt: campaignPrompt,
      campaign_type: 'preset',
      preset_id: presetId,
      social_copy: socialCopy,
      industry: industry,
      templates_version: templatesVersion,
      creative_direction: creativeDirection || null,
    };
    
    console.log('[generate-campaign] Attempting to insert campaign:', campaignInsert);
    
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .insert(campaignInsert)
      .select()
      .single();

    if (campaignError || !campaign) {
      console.error('[generate-campaign] Campaign creation error:', campaignError);
      console.error('[generate-campaign] Campaign error details:', JSON.stringify(campaignError, null, 2));
      throw new Error(`Failed to create campaign: ${campaignError?.message || 'Unknown error'}`);
    }

    console.log('[generate-campaign] Campaign created:', campaign.id);

    // =================================================================
    // COLOR HANDLING
    // Apply brand colors by default so generated creatives match the workspace brand.
    // =================================================================

    // Resolve industry config for v2 campaigns
    const industryConfig = templatesVersion === 'v2' ? INDUSTRY_CONFIGS[industry] : undefined;
    
    if (templatesVersion === 'v2' && industryConfig) {
      console.log(`[generate-campaign] Using industry config for: ${industryConfig.name}`);
    } else if (templatesVersion === 'v2') {
      console.log(`[generate-campaign] V2 campaign but no industry config found for: ${industry}`);
    }

    // ---------------------------------------------------------------
    // Themed campaign flow (brand DNA images + optional AI copy)
    // ---------------------------------------------------------------
    const legacyTheme = preset.themeId ? CAMPAIGN_THEMES[preset.themeId] : null;
    const promptTemplate = dbDefinitionPrompt ?? legacyTheme?.aiPrompt ?? null;
    const isThemedPreset = !!promptTemplate;

    // Resolve brand images for themed campaigns (tag-ordered brand_assets first, then DNA/settings)
    let brandImages: string[] = [];
    let imagePool: string[] = [];
    let urlToTagsForCampaign = new Map<string, string[]>();
    let campaignImagePickState = createCampaignImagePickState();

    if (isThemedPreset) {
      const resolved = resolveBrandImages(brandSettings, brandAssets, brandDna);
      // Tagged hero pool: always from DB `brand_assets` for this workspace (queried above), not from the client body.
      const normalizedAssetImages = normalizeImageUrlArray(brandAssets?.images);
      const imageTagsV2Raw = (brandAssets as { image_tags_v2?: Json | null } | null)?.image_tags_v2 ?? null;
      const rawTagCount = Array.isArray((brandAssets as { image_tags?: unknown } | null)?.image_tags)
        ? (brandAssets as { image_tags: unknown[] }).image_tags.length
        : 0;
      const alignedAssetTags = alignLegacyImageTagsToCount(
        (brandAssets as { image_tags?: unknown } | null)?.image_tags,
        normalizedAssetImages.length,
      );
      const augmented = augmentBrandAssetsWithPlaceholders(
        normalizedAssetImages,
        alignedAssetTags,
        imageTagsV2Raw,
      );
      if (normalizedAssetImages.length === 0 && rawTagCount > 0) {
        console.warn(
          '[generate-campaign] brand_assets.image_tags present but images normalised to 0 URLs — check images column / shape',
        );
      }
      console.log('[generate-campaign] brand_assets for campaign pool (DB):', {
        normalizedImageCount: normalizedAssetImages.length,
        alignedTagCount: alignedAssetTags.length,
        augmentedImageCount: augmented.images.length,
        rawDbImageFieldType: brandAssets?.images == null ? 'null' : typeof brandAssets.images,
      });
      const tagOrdered = selectPhotosForCampaign(
        augmented.images,
        augmented.legacy,
        augmented.v2Json,
        preset.id,
        preset.title,
        {
          max: Math.max(augmented.images.length, 1),
        },
      );
      const seen = new Set(tagOrdered);
      brandImages = [...tagOrdered, ...resolved.filter((u) => !seen.has(u))];
      urlToTagsForCampaign = buildUrlToTagsForPool(
        augmented.images,
        augmented.legacy,
        augmented.v2Json,
        brandImages,
      );
      imagePool = [...new Set(brandImages)].filter((u) => {
        const tags = urlToTagsForCampaign.get(u) ?? ['hand_lifestyle', 'minimal'];
        return !isExcludedFromPhotoPool(tags);
      });
      campaignImagePickState = createCampaignImagePickState();
      console.log(
        `[generate-campaign] Themed campaign — ${brandImages.length} brand images (${tagOrdered.length} tag-ordered from assets first), imagePool: ${imagePool.length}`,
      );
      const imagePoolIndexed = imagePool.map((url, idx) => ({
        idx,
        url,
        tags: urlToTagsForCampaign.get(url) ?? ['hand_lifestyle', 'minimal'],
      }));
      console.log('[generate-campaign] imagePool (full list, url + tags):', JSON.stringify(imagePoolIndexed));
      console.log(
        '[generate-campaign][VERBOSE] imagePool built — summary:',
        JSON.stringify({
          imagePoolLength: imagePool.length,
          brandImagesLength: brandImages.length,
          brandImagesUniqueCount: [...new Set(brandImages)].length,
          tagOrderedLength: tagOrdered.length,
          resolvedTotalFromMerge: resolved.length,
          pickStateInitial: debugSerializePickState(campaignImagePickState),
          entries: imagePoolIndexed,
        }),
      );
      console.log('[generate-campaign] brandImages sample:', {
        count: brandImages.length,
        tagOrderedCount: tagOrdered.length,
        first10: brandImages.slice(0, 10),
      });
      if (brandImages.length > 0) {
        console.log(`[generate-campaign] First images: ${brandImages.slice(0, 3).join(' | ')}`);
      } else {
        console.warn('[generate-campaign] WARNING: zero brand images found across all sources — creatives will have no images');
      }
    }

    // Optionally generate AI copy for themed campaigns (using DB ai_prompt when available)
    let aiCopyResults: { header?: string; description?: string; cta?: string }[] | null = null;
    if (isThemedPreset && promptTemplate) {
      const openaiKey = Deno.env.get('OPENAI_API_KEY');
      if (openaiKey) {
        try {
          const filledPrompt =
            renderPromptTemplate(promptTemplate, {
              brand_name: brandSettings.brand_name || 'Brand',
              tone_of_voice: campaignToneOfVoice,
              audience: campaignAudience,
              offer_details: offerDetails || '',
            }) + campaignBrandVoiceAppendix;

          const themedMaxTokens = preset.creatives.length >= 4 ? 900 : 500;

          console.log('[generate-campaign] Calling OpenAI for themed copy...');
          const rawText = await callAnthropic({
            userMessage: filledPrompt,
            apiKey: openaiKey,
            model: 'gpt-4o',
            temperature: 0.8,
            maxTokens: themedMaxTokens,
          });

          if (rawText) {
            // Strip markdown fences if present
            const jsonText = rawText.replace(/```json?\s*/g, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(jsonText);
            if (Array.isArray(parsed) && parsed.length >= preset.creatives.length) {
              aiCopyResults = parsed;
              console.log('[generate-campaign] AI copy generated successfully');
            }
          } else {
            console.warn('[generate-campaign] AI request failed, using defaults');
          }
        } catch (aiErr: unknown) {
          const msg = aiErr instanceof Error ? aiErr.message : 'Unknown AI error';
          console.warn('[generate-campaign] AI copy generation failed, using defaults:', msg);
        }
      }
    }

    // Generate creatives
    const creatives = [];

    // Build insert payloads first so we can generate per-creative captions in one pass.
    const creativeDrafts: Array<{
      role: string;
      layout_type: string;
      header_text: string;
      description_text: string;
      cta_text: string;
      content_text: string | null;
      insertPayload: Record<string, any>;
    }> = [];

    for (let i = 0; i < preset.creatives.length; i++) {
      const template = preset.creatives[i];
      const rawLayoutType = typeof template.layout_type === 'string' ? template.layout_type : '';
      const resolvedLayoutType = coerceLegacyCampaignLayoutTypeToToggled(rawLayoutType);
      const _workspaceTheme = layoutFamilyToToggledThemeId(brandSettings.layout_family);
      const finalLayoutType = applyToggledThemeOverride(resolvedLayoutType, _workspaceTheme);
      console.log(`[generate-campaign] Drafting creative ${i + 1}/${preset.creatives.length}: ${template.role}`);

      // V2 Templates: monthly_reset_running_on_fumes, last_call_availability_card
      const isV2Template = template.layout_type === 'monthly_reset_running_on_fumes' || 
                          template.layout_type === 'last_call_availability_card';
      
      // Start with preset defaults
      let headerText = template.defaultHeader;
      let ctaText = template.defaultCta;
      let descriptionText = template.defaultDescription;
      let contentText = template.defaultContent || null;

      // --- Themed overrides ---
      let backgroundImageUrl: string | null = null;
      let imageAUrl: string | null = null;
      let imageBUrl: string | null = null;

      if (isThemedPreset) {
        // Override text with AI copy if available
        if (aiCopyResults && aiCopyResults[i]) {
          const row = aiCopyResults[i];
          if (typeof row.header === 'string' && row.header.trim()) {
            headerText = row.header.trim();
          }
          if (typeof row.description === 'string' && row.description.trim()) {
            descriptionText = row.description.trim();
          }
          if (typeof row.cta === 'string' && row.cta.trim()) {
            ctaText = row.cta.trim();
          }
        }

        // Set Instagram handle as @brandname
        const brandHandle = brandSettings.brand_name
          ? `@${brandSettings.brand_name.toLowerCase().replace(/\s+/g, '')}`
          : '';
        contentText = brandHandle;

        // Assign brand images to the correct columns for this layout (per-creative preferred_tags + LRU)
        const creativePreferred = parseCreativePreferredTags(template as Record<string, unknown>);
        const preferredTagsForCreative = creativePreferred ??
          getPreferredTagsForCampaign(preset.id, preset.title);
        const imageSlots = parseImageSlotsFromCreative(template as Record<string, unknown>);
        const assignmentDebugLabel = `creative ${i + 1}/${preset.creatives.length} (role=${template.role})`;

        console.log(
          '[generate-campaign][VERBOSE] BEFORE assignment — pickState + inputs:',
          JSON.stringify({
            label: assignmentDebugLabel,
            imageSlots,
            assignmentMode: imageSlots != null ? 'creative.image_slots' : 'layout_type_slug',
            preferredTagsForCreative,
            preferredTagsSource: creativePreferred ? 'creative.preferred_tags' : 'campaign_title_default',
            imagePoolLength: imagePool.length,
            layoutTypeLength: typeof template.layout_type === 'string' ? template.layout_type.length : 0,
            layoutTypePreview: typeof template.layout_type === 'string'
              ? (template.layout_type.length > 120 ? `${template.layout_type.slice(0, 120)}…` : template.layout_type)
              : null,
            pickState: debugSerializePickState(campaignImagePickState),
          }),
        );

        const imageAssignment = assignImagesToLayoutWithPolicy(
          finalLayoutType,
          imagePool,
          urlToTagsForCampaign,
          preferredTagsForCreative,
          campaignImagePickState,
          assignmentDebugLabel,
          imageSlots,
        );
        backgroundImageUrl = imageAssignment.background_image_url;
        imageAUrl = imageAssignment.image_a_url;
        imageBUrl = imageAssignment.image_b_url;

        console.log(
          '[generate-campaign][VERBOSE] AFTER assignment — resolved slots + pickState:',
          JSON.stringify({
            label: assignmentDebugLabel,
            preferredTagsForCreative,
            assignedSlots: {
              background_image_url: backgroundImageUrl,
              image_a_url: imageAUrl,
              image_b_url: imageBUrl,
            },
            pickState: debugSerializePickState(campaignImagePickState),
          }),
        );
      }
      
      // For v2 campaigns with v2 templates, apply industry defaults
      if (templatesVersion === 'v2' && isV2Template && industryConfig) {
        console.log(`[generate-campaign] Applying industry defaults to v2 template: ${template.layout_type}`);
        
        // Apply industry text defaults, falling back to preset defaults
        headerText = industryConfig.textDefaults?.heading_1 || headerText;
        ctaText = industryConfig.textDefaults?.cta || ctaText;
        
        // For v2, description could map to body or heading_2
        if (industryConfig.textDefaults?.body) {
          descriptionText = industryConfig.textDefaults.body;
        }
        
        console.log(`[generate-campaign] Industry-applied text - header: "${headerText}", cta: "${ctaText}"`);
      }

      // Resolve brand colors: primary_colour/secondary_colour first, fallback to colours array
      const coloursArray = normalizeColoursArray(brandSettings.colours);
      const brandPrimary =
        (typeof brandSettings.primary_colour === 'string' ? brandSettings.primary_colour : null) ||
        (coloursArray[0] || null);
      const brandSecondary =
        (typeof brandSettings.secondary_colour === 'string' ? brandSettings.secondary_colour : null) ||
        (coloursArray[1] || null);

      // Default: apply workspace brand colours on creation (no separate on-image text preference).
      let creativeHeaderColor = brandSecondary;
      let creativeCTABgColor = brandPrimary;
      let creativeDescriptionColor = brandSecondary;
      const ctaBgHex =
        typeof creativeCTABgColor === 'string' && creativeCTABgColor.trim()
          ? creativeCTABgColor.trim()
          : '#101828';
      let creativeCTATextColor = ctaTextColorForBackground(ctaBgHex, null);

      const insertPayload: Record<string, any> = {
        campaign_id: campaign.id,
        layout_type: finalLayoutType,
        aspect_ratio: '1080x1350',
        background_image_url: backgroundImageUrl,
        background_source: isThemedPreset ? 'brand_dna' : 'ai_generated',
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText,
        show_header: true,
        show_description: descriptionText !== '',
        show_cta: ctaText !== '',
        show_logo: true,
        brand_logo_url: brandSettings.logo_url,
        font_family: brandSettings.font_family || 'Poppins',
        header_color: creativeHeaderColor,
        header_font_size: 48,
        description_color: creativeDescriptionColor,
        description_font_size: 24,
        cta_text_color: creativeCTATextColor,
        cta_bg_color: creativeCTABgColor,
        cta_font_size: 18,
      };

      // Add multi-image columns for side-by-side / stacked layouts
      if (imageAUrl) insertPayload.image_a_url = imageAUrl;
      if (imageBUrl) insertPayload.image_b_url = imageBUrl;

      creativeDrafts.push({
        role: template.role,
        layout_type: finalLayoutType,
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText,
        insertPayload,
      });
    }

    // -----------------------------------------------------------------
    // Per-creative captions (stored on creatives.caption_text)
    // -----------------------------------------------------------------
    const openaiKeyForCaptions = Deno.env.get('OPENAI_API_KEY') || null;
    let captionResults: string[] | null = null;

    const buildFallbackCaption = (d: (typeof creativeDrafts)[number]) => {
      const parts = [
        (d.header_text || '').trim(),
        (d.description_text || '').trim(),
      ].filter(Boolean);
      const base = parts.join('\n\n').trim();
      if (base) return base;
      // Final fallback: use campaign description so the field isn't blank.
      return (preset.description || campaign.description || '').toString().trim();
    };

    if (openaiKeyForCaptions) {
      try {
        const captionPrompt = `
You are a social media copywriter for ${brandSettings.brand_name || 'this brand'}.
Tone of voice: ${campaignToneOfVoice}.
Target audience: ${campaignAudience}.
${creativeDirection ? `Creative direction: ${creativeDirection}.` : ''}${campaignExamplesSection}
${offerDetails ? `Offer details: ${offerDetails}.` : ''}

Write ONE Instagram caption per creative.
- Captions should be relevant to the on-image text and the creative role.
- 1–3 short paragraphs, friendly and on-brand.
- Do NOT include markdown fences.

Creatives (in order):
${creativeDrafts
  .map((d, idx) => {
    const h = (d.header_text || '').replace(/\s+/g, ' ').trim();
    const desc = (d.description_text || '').replace(/\s+/g, ' ').trim();
    const cta = (d.cta_text || '').replace(/\s+/g, ' ').trim();
    return `${idx + 1}. role=${d.role}; layout_type=${d.layout_type}; header="${h}"; description="${desc}"; cta="${cta}"`;
  })
  .join('\n')}

Return ONLY a JSON array of strings with length ${creativeDrafts.length}.`.trim();

        console.log('[generate-campaign] Calling OpenAI for per-creative captions...');
        const rawText = await callAnthropic({
          userMessage: captionPrompt,
          apiKey: openaiKeyForCaptions,
          model: 'gpt-4o-mini',
          temperature: 0.8,
          maxTokens: 700,
        });

        if (rawText) {
          const jsonText = rawText.replace(/```json?\s*/g, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(jsonText);
          if (Array.isArray(parsed) && parsed.length >= creativeDrafts.length) {
            captionResults = parsed
              .slice(0, creativeDrafts.length)
              .map((v) => (typeof v === 'string' ? v.trim() : ''))
              .map((v, idx) => (v ? v : buildFallbackCaption(creativeDrafts[idx])));
            console.log('[generate-campaign] Per-creative captions generated successfully');
          } else {
            console.warn('[generate-campaign] Caption response not an array, using fallbacks');
          }
        } else {
          console.warn('[generate-campaign] AI caption request failed, using fallbacks');
        }
      } catch (capErr: unknown) {
        const msg = capErr instanceof Error ? capErr.message : 'Unknown caption AI error';
        console.warn('[generate-campaign] Caption generation failed, using fallbacks:', msg);
      }
    }

    // Insert creatives with caption_text populated
    for (let i = 0; i < creativeDrafts.length; i++) {
      const draft = creativeDrafts[i];
      const caption = captionResults ? captionResults[i] : buildFallbackCaption(draft);
      draft.insertPayload.caption_text = caption;

      const { data: creative, error: creativeError } = await supabase
        .from('creatives')
        .insert(draft.insertPayload)
        .select()
        .single();

      if (creativeError || !creative) {
        console.error('[generate-campaign] Creative creation error:', creativeError);
        throw new Error(`Failed to create creative ${i + 1}`);
      }

      creatives.push(creative);
      console.log(`[generate-campaign] Creative ${i + 1} created successfully with layout_type: ${creative.layout_type}`);

      const toggledSpec = parseToggledLayoutType(creative.layout_type ?? '');
      if (toggledSpec) {
        const businessName =
          (typeof brandSettings.business_name === 'string' && brandSettings.business_name.trim()
            ? brandSettings.business_name.trim()
            : '') || (typeof brandSettings.brand_name === 'string' ? brandSettings.brand_name.trim() : 'Brand');
        const rowForRender = {
          ...creative,
          toggled_layout_id: toggledSpec.layout,
          toggled_theme_id: toggledSpec.theme,
          instagram_handle: brandSettings.instagram_handle ?? null,
          business_name: businessName,
        };
        const aiHtml = renderToggledCreativeDbRow(rowForRender);
        const mergedFields = mergeToggledFieldsFromCreative(rowForRender);
        if (aiHtml && mergedFields) {
          const { error: toggledUpError } = await supabase
            .from('creatives')
            .update({
              ai_html: aiHtml,
              toggled_layout_id: toggledSpec.layout,
              toggled_theme_id: toggledSpec.theme,
              toggled_fields: mergedFields as unknown as Record<string, unknown>,
            })
            .eq('id', creative.id);
          if (toggledUpError) {
            console.warn('[generate-campaign] toggled SSR cache update failed:', toggledUpError.message);
          }
        }
      }
    }

    console.log('[generate-campaign] All creatives created successfully');
    console.log('[generate-campaign] Response creatives:', creatives.map(c => ({ id: c.id, layout_type: c.layout_type })));

    return new Response(
      JSON.stringify({
        success: true,
        campaign: campaign,
        creatives: creatives,
        creative_direction: creativeDirection || null,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[generate-campaign] Error:', error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'workspaceId is required',
      'Invalid workspaceId format',
      'Workspace not found or access denied',
      'Only preset campaigns are supported in this version',
      'presetId is required for preset campaigns',
      'Brand settings not found for workspace',
      'Preset not found',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const isSafe = safeMessages.includes(rawMessage);
    const errorMessage = isSafe ? rawMessage : 'An error occurred generating the campaign. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
