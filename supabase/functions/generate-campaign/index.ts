import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import * as Mustache from 'https://esm.sh/mustache@4.2.0';
import { validateUUID, requireActiveSubscription } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { brandCardToBrandOverrides, parseBrandCard, resolveBrandOverridesForWorkspace } from '../_shared/brand-card.ts';
import { canonicalBrandAssetKeys, stringSetsMatch } from '../_shared/brand-asset-rules.ts';
import { normalizeColoursArray } from '../_shared/brand-style-utils.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import {
  parseBrandLayoutLibraryForGeneration,
  selectBrandLayoutForCreative,
  withBrandLayoutLibraryFields,
} from '../_shared/brand-layout-library.ts';
import {
  createCampaignImagePickState,
  filterUsableWorkPhotoAssets,
  getPreferredTagsForCampaign,
  isExcludedFromPhotoPool,
  isUsableWorkPhotoTags,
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
import {
  buildWeeklyFallbackCopy,
  isOnlyInternalPlanningValue,
  resolveDistinctWeeklyCaptions,
  resolveWeeklyCopyText,
  selectGroundedAdviceContext,
  validateWeeklyPackCopy,
  type WeeklyFallbackContext,
} from '../_shared/weekly-copy-quality.ts';
import { generatedThemeToBrandOverrides, mergeToggledFieldsFromCreative, renderToggledCreativeDbRow } from '../_dist/toggled-ssr.mjs';

const corsHeaders = getCorsHeaders();
const BRAND_LAYOUT_LIBRARY_GENERATION_ENABLED = Deno.env.get('BRAND_LAYOUT_LIBRARY_GENERATION_ENABLED') === 'true';

function layoutFamilyToToggledThemeId(family: string | null | undefined): string | null {
  const map: Record<string, string> = {
    'editorial-minimal': 'studio-minimal',
    'cool-girl': 'downtown-muse',
    'bold-promo': 'night-luxe',
    'editorial-luxury': 'editorial-luxury',
    'studio-minimal': 'studio-minimal',
    'downtown-muse': 'downtown-muse',
    'night-luxe': 'night-luxe',
  };
  return (family && map[family]) ? map[family]! : null;
}

function applyToggledThemeOverride(layoutType: string, themeId: string | null): string {
  if (!themeId || !layoutType.startsWith('toggled:')) return layoutType;
  const parts = layoutType.split(':');
  if (parts.length !== 3) return layoutType;
  return `toggled:${parts[1]}:${themeId}`;
}

function defaultCardToggledLayoutType(preferredLayoutStyle: string | null | undefined): string {
  return `toggled:hero:${layoutFamilyToToggledThemeId(preferredLayoutStyle) ?? 'studio-minimal'}`;
}

function isWeeklyPackPreset(presetId: string | undefined): boolean {
  if (!presetId) return false;
  return presetId === 'this_weeks_content' || presetId.startsWith('weekly_content');
}

function countUsableWorkPhotos(brandAssets: Record<string, unknown> | null): number {
  const images = normalizeImageUrlArray(brandAssets?.images);
  if (images.length === 0) return 0;

  const legacy = alignLegacyImageTagsToCount(brandAssets?.image_tags, images.length);
  const v2Raw = (brandAssets as { image_tags_v2?: Json | null } | null)?.image_tags_v2 ?? null;

  return images.filter((_url, index) => {
    const tags = [
      legacy[index] ?? 'lifestyle',
      ...effectiveTagsForImageIndex(index, legacy, v2Raw),
    ].map((tag) => tag.trim().toLowerCase());
    return isUsableWorkPhotoTags(tags);
  }).length;
}

function normalizeReferenceUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
        .map((url) => url.trim()),
    ),
  ).sort();
}

function activeStyleReferenceUrlsForAssets(brandAssets: Record<string, unknown> | null): string[] {
  const active = normalizeReferenceUrls((brandAssets as { style_reference_active_urls?: unknown } | null)?.style_reference_active_urls);
  if (active.length > 0) return active;

  const images = normalizeImageUrlArray(brandAssets?.images);
  const tags = alignLegacyImageTagsToCount(brandAssets?.image_tags, images.length);
  return normalizeReferenceUrls(
    images.filter((_url, index) => {
      const tag = tags[index]?.trim().toLowerCase();
      return tag === 'style_reference' || tag === 'good_example';
    }),
  );
}

function activeStyleReferenceKeysForAssets(brandAssets: Record<string, unknown> | null): string[] {
  return canonicalBrandAssetKeys(activeStyleReferenceUrlsForAssets(brandAssets));
}

function confirmedStyleReferenceUrlsForCard(card: NonNullable<ReturnType<typeof parseBrandCard>>): string[] {
  const sourceInputs = card.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== 'object' || Array.isArray(sourceInputs)) return [];
  return normalizeReferenceUrls((sourceInputs as { styleReferenceUrls?: unknown }).styleReferenceUrls);
}

function confirmedStyleReferenceKeysForCard(card: NonNullable<ReturnType<typeof parseBrandCard>>): string[] {
  const sourceInputs = card.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== 'object' || Array.isArray(sourceInputs)) return [];
  return canonicalBrandAssetKeys((sourceInputs as { styleReferenceKeys?: unknown }).styleReferenceKeys);
}

function styleReferenceInputsMatch(
  card: NonNullable<ReturnType<typeof parseBrandCard>>,
  brandAssets: Record<string, unknown> | null,
): { matches: boolean; usedKeys: boolean } {
  const confirmedKeys = confirmedStyleReferenceKeysForCard(card);
  const activeKeys = activeStyleReferenceKeysForAssets(brandAssets);
  if (confirmedKeys.length > 0 || activeKeys.length > 0) {
    return { matches: stringSetsMatch(confirmedKeys, activeKeys), usedKeys: true };
  }
  return {
    matches: stringSetsMatch(confirmedStyleReferenceUrlsForCard(card), activeStyleReferenceUrlsForAssets(brandAssets)),
    usedKeys: false,
  };
}

function assertWeeklyBrandReadiness(params: {
  presetId: string | undefined;
  brandAssets: Record<string, unknown> | null;
  brandCardColumnMissing: boolean;
}): { brandCard: NonNullable<ReturnType<typeof parseBrandCard>>; styleReferenceKeyMatch: boolean; usableWorkPhotoCount: number } | null {
  if (!isWeeklyPackPreset(params.presetId)) return null;

  if (params.brandCardColumnMissing) {
    throw new Error('Brand identity setup is not ready yet. Apply the brand_card migration before generating weekly packs.');
  }

  const confirmedAt = (params.brandAssets as { brand_card_confirmed_at?: unknown } | null)?.brand_card_confirmed_at;
  if (typeof confirmedAt !== 'string' || confirmedAt.trim().length === 0) {
    throw new Error('Confirm your Brand Identity in Brand DNA before generating a weekly pack.');
  }

  const brandCard = parseBrandCard(params.brandAssets?.brand_card);
  if (!brandCard) {
    throw new Error('Your saved Brand Identity is invalid. Reconfirm it in Brand DNA before generating a weekly pack.');
  }

  const styleReferenceMatch = styleReferenceInputsMatch(brandCard, params.brandAssets);
  if (!styleReferenceMatch.matches) {
    throw new Error('Confirm your updated Brand Identity in Brand DNA before generating a weekly pack.');
  }

  const workPhotoCount = countUsableWorkPhotos(params.brandAssets);
  if (workPhotoCount < 1) {
    throw new Error('Add at least one nail work photo before generating a weekly pack.');
  }

  return {
    brandCard,
    styleReferenceKeyMatch: styleReferenceMatch.usedKeys && styleReferenceMatch.matches,
    usableWorkPhotoCount: workPhotoCount,
  };
}

function humanizeBrandToken(value: string | null | undefined): string {
  return String(value || '')
    .trim()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');
}

function summarizeConfirmedBrandIdentity(card: ReturnType<typeof parseBrandCard>): string {
  if (!card) return '';
  const palette = [
    `background ${card.palette.background}`,
    `surface ${card.palette.surface}`,
    `ink ${card.palette.ink}`,
    `accent ${card.palette.accent}`,
  ].join(', ');
  const type = [
    humanizeBrandToken(card.typography.headingCategory),
    card.typography.headingFontId,
    humanizeBrandToken(card.typography.labelCategory),
  ].filter(Boolean).join(' / ');
  const photo = [
    humanizeBrandToken(card.photo.temperature),
    humanizeBrandToken(card.photo.brightness),
    humanizeBrandToken(card.photo.contrast),
  ].filter(Boolean).join(' / ');
  const mood = card.moodTags.length ? card.moodTags.map(humanizeBrandToken).join(', ') : '';
  const avoid = card.avoid?.length ? card.avoid.join(', ') : '';

  return [
    `Confirmed Brand Identity: ${card.brandName || 'Brand'}`,
    `Palette: ${palette}`,
    `Typography: ${type}`,
    `Photo style: ${photo}`,
    `Layout feel: ${humanizeBrandToken(card.preferredLayoutStyle)}`,
    mood ? `Mood tags: ${mood}` : '',
    avoid ? `Avoid: ${avoid}` : '',
    'Use this as identity context only. Choose from approved templates and do not invent CSS/layouts.',
  ].filter(Boolean).join('\n');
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

type CampaignQualityContext = {
  brandName: string;
  brandSummary: string;
  confirmedBrandIdentity: string;
  vibePack: VibePackContext;
  toneOfVoice: string;
  audience: string;
  voiceSample: string;
  keyServices: string[];
  serviceMenuSummary: string;
  proofPointSummary: string;
  bookingLink: string;
  defaultCta: string;
  avoidPhrases: string[];
  mostProfitableService: string;
  quietPeriods: string;
  currentOffer: string;
  preferredContentGoal: string;
  opportunityTitle: string;
  opportunityWhy: string;
  opportunityAngle: string;
  opportunityVisualDirection: string;
  opportunityCaptionDirection: string;
  opportunitySourceType: string;
  presetId: string;
  presetTitle: string;
  presetIntent: string;
  postRoles: string[];
  ownerContext: string;
  ownerProvidedDetails: string;
  groundedAdvice: string;
};

type VibePackId = 'minimal-luxe' | 'soft-pink-studio' | 'bold-glam' | 'clean-clinic' | 'unknown';

type VibePackContext = {
  id: VibePackId;
  presetId: string;
  name: string;
  description: string;
  colours: string;
  typographyDirection: string;
  spacingDensity: string;
  imageTreatment: string;
  layoutStyle: string;
  toneOfVoice: string;
  avoid: string[];
  nailTechUsageNotes: string[];
  copyRules: string[];
  layoutRules: string[];
  recommendedLayouts: string[];
  understatedCta: boolean;
};

type IndustryConfig = {
  id: string;
  name: string;
  textDefaults?: {
    heading_1?: string;
    heading_2?: string;
    cta?: string;
    body?: string;
  };
  iconDefaults?: Record<string, string>;
  imageDefaults?: Record<string, string>;
};

type CampaignCreativeTemplate = {
  layout_type?: string;
  layoutId?: string;
  role?: string;
  defaultHeader?: string;
  defaultDescription?: string;
  defaultCta?: string;
  defaultContent?: string;
  preferred_tags?: unknown;
  image_slots?: unknown;
};

type CampaignPresetDefinition = {
  id?: string;
  title?: string;
  description?: string;
  category?: string;
  creatives?: CampaignCreativeTemplate[];
  themeId?: string;
};

type CampaignThemeDefinition = {
  aiPrompt?: string;
};

type CampaignDefinitionRow = {
  id?: string;
  title?: string;
  description?: string;
  category?: string;
  creatives?: unknown;
  ai_prompt?: string | null;
  creative_direction?: string | null;
  intent_key?: string | null;
};

type ServiceMenuItem = {
  name: string;
  category?: string;
  price_from?: string;
  duration?: string;
  description?: string;
  priority?: boolean;
  best_for?: string;
  seasonal_tags?: string[];
};

type ProofPoint = {
  title: string;
  result: string;
  service?: string;
  notes?: string;
};

type ParsedCampaignMemory = {
  services: ServiceMenuItem[];
  proofPoints: ProofPoint[];
  booking: {
    booking_link?: string;
    default_cta?: string;
    lead_time?: string;
    quiet_periods?: string;
    preferred_booking_method?: string;
  };
  defaults: {
    preferred_goal?: string;
    current_offer?: string;
    offer_terms?: string;
    offer_expiry?: string;
    must_mention?: string[];
    avoid_phrases?: string[];
  };
  priorityService: string;
};

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function normaliseTextArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function asObject(value: unknown): Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

type AiCreativeCopy = {
  header?: string;
  description?: string;
  cta?: string;
};

/** Validate the copy-only AI contract without letting one incomplete item fail the pack. */
function normalizeAiCreativeCopy(raw: unknown, expectedCount: number): AiCreativeCopy[] | null {
  if (!Array.isArray(raw)) return null;

  const copy = Array.from({ length: expectedCount }, (_, index) => {
    const item = asObject(raw[index]);
    return {
      header: firstText(item.title, item.header, item.headline) || undefined,
      description: firstText(item.subtitle, item.description, item.body) || undefined,
      cta: firstText(item.cta) || undefined,
    };
  });

  return copy.some((item) => item.header || item.description || item.cta) ? copy : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(asString).filter(Boolean);
}

function parseCampaignMemory(settings: Record<string, unknown>): ParsedCampaignMemory {
  const flatServices = normaliseTextArray(settings.key_services);
  const services = Array.isArray(settings.service_menu)
    ? settings.service_menu.map((item): ServiceMenuItem | null => {
        const object = asObject(item);
        const name = asString(object.name);
        if (!name) return null;
        return {
          name,
          category: asString(object.category) || undefined,
          price_from: asString(object.price_from) || undefined,
          duration: asString(object.duration) || undefined,
          description: asString(object.description) || undefined,
          priority: Boolean(object.priority),
          best_for: asString(object.best_for) || undefined,
          seasonal_tags: asStringArray(object.seasonal_tags),
        };
      }).filter((item): item is ServiceMenuItem => item != null)
    : flatServices.map((name) => ({
        name,
        priority: asString(settings.most_profitable_service).toLowerCase() === name.toLowerCase(),
        seasonal_tags: [],
      }));
  const proofPoints = Array.isArray(settings.proof_points)
    ? settings.proof_points.map((item): ProofPoint | null => {
        const object = asObject(item);
        const title = asString(object.title);
        const result = asString(object.result);
        if (!title && !result) return null;
        return {
          title: title || result,
          result: result || title,
          service: asString(object.service) || undefined,
          notes: asString(object.notes) || undefined,
        };
      }).filter((item): item is ProofPoint => item != null)
    : [];
  const bookingRaw = asObject(settings.booking_preferences);
  const defaultsRaw = asObject(settings.campaign_defaults);
  const priorityService = services.find((service) => service.priority)?.name || asString(settings.most_profitable_service) || services[0]?.name || '';

  return {
    services,
    proofPoints,
    booking: {
      booking_link: asString(bookingRaw.booking_link) || asString(settings.booking_link),
      default_cta: asString(bookingRaw.default_cta),
      lead_time: asString(bookingRaw.lead_time) || asString(settings.booking_lead_time),
      quiet_periods: asString(bookingRaw.quiet_periods) || asString(settings.quiet_periods),
      preferred_booking_method: asString(bookingRaw.preferred_booking_method),
    },
    defaults: {
      preferred_goal: asString(defaultsRaw.preferred_goal) || asString(settings.preferred_content_goal),
      current_offer: asString(defaultsRaw.current_offer) || asString(settings.current_offer),
      offer_terms: asString(defaultsRaw.offer_terms),
      offer_expiry: asString(defaultsRaw.offer_expiry),
      must_mention: asStringArray(defaultsRaw.must_mention),
      avoid_phrases: asStringArray(defaultsRaw.avoid_phrases),
    },
    priorityService,
  };
}

function serviceSummary(services: ServiceMenuItem[]): string {
  return services
    .map((service) => [
      service.name,
      service.category ? `category: ${service.category}` : '',
      service.price_from ? `from ${service.price_from}` : '',
      service.duration ? service.duration : '',
      service.best_for ? `best for ${service.best_for}` : '',
      service.seasonal_tags?.length ? `tags: ${service.seasonal_tags.join(', ')}` : '',
    ].filter(Boolean).join(' | '))
    .join('\n');
}

function proofSummary(points: ProofPoint[]): string {
  return points
    .map((point) => [point.title, point.result, point.service ? `service: ${point.service}` : '', point.notes].filter(Boolean).join(' | '))
    .join('\n');
}

const VIBE_PACK_DEFAULTS: Record<VibePackId, VibePackContext> = {
  'minimal-luxe': {
    id: 'minimal-luxe',
    presetId: 'minimal-luxe',
    name: 'Minimal Luxe',
    description: 'Clean, calm, premium, neutral, spacious, editorial, high-end.',
    colours: 'Warm off-whites, taupe neutrals, soft stone, and deep espresso ink.',
    typographyDirection: 'Refined serif headlines with quiet sans labels.',
    spacingDensity: 'Airy spacing with lots of negative space.',
    imageTreatment: 'Natural nail photos in thin frames or spacious editorial crops.',
    layoutStyle: 'editorial-luxury',
    toneOfVoice: 'Calm, premium, polished, concise, and reassuring.',
    avoid: ['loud promo language', 'neon colours', 'busy collages', 'hard-sell urgency', 'cartoon styling'],
    nailTechUsageNotes: [
      'Best for BIAB, nude sets, clean manicures, bridal nails, and premium maintenance posts.',
      'Use short headlines, calm CTAs, and plenty of whitespace around real nail photos.',
    ],
    copyRules: [
      'Use sparse, premium copy with quiet confidence.',
      'Prefer understated CTAs such as "Book similar", "View slots", or "Save this".',
      'Avoid loud urgency, hype words, and discount-led language unless the owner provided it.',
    ],
    layoutRules: [
      'Prefer image-led editorial layouts.',
      'Leave negative space and avoid dense promo cards.',
      'Use proof and education posts in quiet type-led or photo-led compositions.',
    ],
    recommendedLayouts: ['photo', 'split', 'quote', 'treatment', 'proof'],
    understatedCta: true,
  },
  'soft-pink-studio': {
    id: 'soft-pink-studio',
    presetId: 'soft-pink-studio',
    name: 'Soft Pink Studio',
    description: 'Feminine, soft, warm, pretty, beauty-led, gentle pinks, creams, and soft salon energy.',
    colours: 'Blush pinks, warm cream, rose beige, and soft cocoa text.',
    typographyDirection: 'Rounded sans headlines with friendly beauty-studio labels.',
    spacingDensity: 'Balanced spacing with soft cards and gentle rhythm.',
    imageTreatment: 'Warm, bright nail photos in rounded cards or soft collage slots.',
    layoutStyle: 'cool-girl',
    toneOfVoice: 'Warm, feminine, friendly, beauty-led, and gently confident.',
    avoid: ['childish energy', 'overly glittery wording', 'clinical coldness', 'black-heavy layouts', 'aggressive urgency'],
    nailTechUsageNotes: [
      'Best for pink sets, builder gel, nail art menus, client reminders, and pretty booking prompts.',
      'Use approachable captions and soft CTAs that still make booking clear.',
    ],
    copyRules: [
      'Write in a soft, friendly beauty-studio voice.',
      'Use gentle booking reminders, not pressure.',
      'Avoid childish, glittery, or overly cute language.',
    ],
    layoutRules: [
      'Prefer warm photo-led and soft service layouts.',
      'Use rounded cards, light hierarchy, and gentle reminders.',
      'Avoid black-heavy or dramatic promo layouts unless the owner explicitly asks.',
    ],
    recommendedLayouts: ['photo', 'slots', 'treatment', 'menu', 'proof'],
    understatedCta: true,
  },
  'bold-glam': {
    id: 'bold-glam',
    presetId: 'bold-glam',
    name: 'Bold Glam',
    description: 'Confident, high-impact, glossy, dramatic, promotional, strong contrast, bolder booking/posting energy.',
    colours: 'Near-black, ivory, glossy pink, berry, and deep charcoal contrast.',
    typographyDirection: 'High-contrast serif or bold display headlines with confident labels.',
    spacingDensity: 'Dense, high-impact compositions with strong hierarchy.',
    imageTreatment: 'Glossy close crops, dramatic framing, and confident promo layouts.',
    layoutStyle: 'bold-promo',
    toneOfVoice: 'Confident, direct, glossy, promotional, and booking-focused.',
    avoid: ['nightclub flyer energy', 'cheap template language', 'timid CTAs', 'overcrowded price lists'],
    nailTechUsageNotes: [
      'Best for statement nails, flash offers, payday booking pushes, launches, and limited slots.',
      'Use punchy headlines and clear CTAs while keeping the real nail photo untouched.',
    ],
    copyRules: [
      'Use confident, direct, booking-focused copy.',
      'Make hierarchy punchier, but keep it premium.',
      'Avoid nightclub flyer energy, cheap hype, and invented scarcity.',
    ],
    layoutRules: [
      'Prefer stronger promo, availability, and proof layouts.',
      'Use high contrast and clear CTAs when booking data exists.',
      'Keep the nail photo as the hero, not a generated background.',
    ],
    recommendedLayouts: ['promo', 'slots', 'photo', 'voucher', 'proof'],
    understatedCta: false,
  },
  'clean-clinic': {
    id: 'clean-clinic',
    presetId: 'clean-clinic',
    name: 'Clean Clinic',
    description: 'Fresh, structured, minimal, professional, skincare/aesthetic-clinic inspired, clean whites, soft greys, polished and trustworthy.',
    colours: 'Clean whites, soft grey-green, mist, sage, and precise dark ink.',
    typographyDirection: 'Precise geometric sans headlines with structured supporting labels.',
    spacingDensity: 'Balanced, orderly spacing with clear service hierarchy.',
    imageTreatment: 'Bright neutral nail photos in clean rounded cards or clinic-style grids.',
    layoutStyle: 'editorial-minimal',
    toneOfVoice: 'Professional, clear, fresh, trustworthy, and polished.',
    avoid: ['cold medical language', 'boring corporate copy', 'messy collage', 'overly cute copy', 'chaotic colour mixing'],
    nailTechUsageNotes: [
      'Best for structured manicures, treatment education, price/service clarity, and trust-building posts.',
      'Use factual headlines, clean service details, and polished booking prompts.',
    ],
    copyRules: [
      'Use professional, clear, trustworthy copy.',
      'Make education, service, and policy posts feel structured and useful.',
      'Avoid cold medical wording and bland corporate filler.',
    ],
    layoutRules: [
      'Prefer structured education, checklist, treatment, service, and proof layouts.',
      'Use clean hierarchy with fresh clinic-inspired spacing.',
      'Avoid chaotic collage or dramatic promo styling.',
    ],
    recommendedLayouts: ['treatment', 'checklist', 'menu', 'proof', 'notice', 'photo'],
    understatedCta: true,
  },
  unknown: {
    id: 'unknown',
    presetId: '',
    name: 'Vibe Pack',
    description: 'Selected BrandCard styling.',
    colours: '',
    typographyDirection: '',
    spacingDensity: '',
    imageTreatment: '',
    layoutStyle: '',
    toneOfVoice: '',
    avoid: [],
    nailTechUsageNotes: [],
    copyRules: [],
    layoutRules: [],
    recommendedLayouts: ['photo', 'slots', 'treatment', 'proof', 'menu'],
    understatedCta: true,
  },
};

function normaliseVibePackId(value: unknown, preferredLayoutStyle?: string | null): VibePackId {
  const raw = asString(value).toLowerCase();
  const aliases: Record<string, VibePackId> = {
    'minimal-luxe': 'minimal-luxe',
    'soft-editorial': 'minimal-luxe',
    'editorial-luxury': 'minimal-luxe',
    'soft-pink-studio': 'soft-pink-studio',
    'warm-minimal': 'soft-pink-studio',
    'bold-glam': 'bold-glam',
    'glossy-bold': 'bold-glam',
    'clean-clinic': 'clean-clinic',
  };
  if (aliases[raw]) return aliases[raw]!;
  if (preferredLayoutStyle === 'bold-promo') return 'bold-glam';
  if (preferredLayoutStyle === 'cool-girl') return 'soft-pink-studio';
  if (preferredLayoutStyle === 'editorial-luxury') return 'minimal-luxe';
  if (preferredLayoutStyle === 'editorial-minimal') return 'clean-clinic';
  return 'unknown';
}

function readVibePackContext(card: ReturnType<typeof parseBrandCard>): VibePackContext {
  if (!card) return VIBE_PACK_DEFAULTS.unknown;
  const metadata = asObject(card.metadata);
  const sourceInputs = asObject(metadata.sourceInputs);
  const vibePackRaw = asObject(metadata.vibePack);
  const id = normaliseVibePackId(
    firstText(metadata.vibePackId, sourceInputs.vibePackId, metadata.presetId, sourceInputs.presetId),
    card.preferredLayoutStyle,
  );
  const base = VIBE_PACK_DEFAULTS[id] ?? VIBE_PACK_DEFAULTS.unknown;
  const coloursRaw = asObject(vibePackRaw.colours);
  const palette = asStringArray(coloursRaw.palette);
  const coloursSummary = [
    asString(coloursRaw.summary),
    palette.length ? `Palette: ${palette.join(', ')}` : '',
  ].filter(Boolean).join(' ');
  return {
    ...base,
    presetId: firstText(metadata.presetId, sourceInputs.presetId, base.presetId, id === 'unknown' ? '' : id),
    name: firstText(vibePackRaw.name, metadata.presetName, base.name),
    description: firstText(vibePackRaw.description, base.description),
    colours: firstText(coloursSummary, base.colours),
    typographyDirection: firstText(vibePackRaw.typographyDirection, metadata.typographyDirection, base.typographyDirection),
    spacingDensity: firstText(vibePackRaw.spacingDensity, metadata.spacingDensity, base.spacingDensity),
    imageTreatment: firstText(vibePackRaw.imageTreatment, metadata.imageTreatment, base.imageTreatment),
    layoutStyle: firstText(vibePackRaw.layoutStyle, metadata.preferredLayoutStyle, card.preferredLayoutStyle, base.layoutStyle),
    toneOfVoice: firstText(vibePackRaw.toneOfVoice, metadata.toneOfVoice, base.toneOfVoice),
    avoid: Array.from(new Set([...base.avoid, ...asStringArray(vibePackRaw.avoid), ...card.avoid])),
    nailTechUsageNotes: asStringArray(vibePackRaw.nailTechUsageNotes).length
      ? asStringArray(vibePackRaw.nailTechUsageNotes)
      : base.nailTechUsageNotes,
  };
}

function summarizeVibePackForPrompt(vibe: VibePackContext): string {
  if (vibe.id === 'unknown') return '';
  return [
    `Selected vibe pack: ${vibe.name} (${vibe.id}).`,
    vibe.description ? `Pack description: ${vibe.description}` : '',
    vibe.colours ? `Pack colours: ${vibe.colours}` : '',
    vibe.typographyDirection ? `Typography direction: ${vibe.typographyDirection}` : '',
    vibe.spacingDensity ? `Spacing/density: ${vibe.spacingDensity}` : '',
    vibe.imageTreatment ? `Image treatment: ${vibe.imageTreatment}` : '',
    vibe.layoutStyle ? `Layout style: ${vibe.layoutStyle}` : '',
    vibe.toneOfVoice ? `Pack tone: ${vibe.toneOfVoice}` : '',
    vibe.copyRules.length ? `Pack copy rules: ${vibe.copyRules.join(' ')}` : '',
    vibe.layoutRules.length ? `Pack layout rules: ${vibe.layoutRules.join(' ')}` : '',
    vibe.avoid.length ? `Pack must avoid: ${vibe.avoid.join(', ')}.` : '',
    vibe.nailTechUsageNotes.length ? `Nail-tech usage notes: ${vibe.nailTechUsageNotes.join(' ')}` : '',
  ].filter(Boolean).join('\n');
}

function inferWeeklyPostType(params: {
  role: string;
  index: number;
  total: number;
  memory: ParsedCampaignMemory;
}): string {
  const role = params.role.toLowerCase();
  const hasServices = params.memory.services.length > 0;
  const hasPrices = params.memory.services.some((service) => Boolean(service.price_from));
  const hasAvailability = Boolean(params.memory.booking.quiet_periods || params.memory.booking.booking_link || params.memory.booking.preferred_booking_method);
  const hasProof = params.memory.proofPoints.length > 0;

  if (/\b(proof|testimonial|review|result|transformation)\b/.test(role)) {
    return hasProof ? 'testimonial_or_proof_post' : 'image_led_nail_work_post';
  }
  if (/\b(showcase|portfolio|recent|work|set)\b/.test(role)) return 'image_led_nail_work_post';
  if (/\b(booking|availability|slot|urgency|closer|offer)\b/.test(role)) {
    if (hasAvailability) return 'availability_or_booking_post';
    if (hasServices) return hasPrices ? 'service_price_or_policy_post' : 'service_spotlight_post';
    return 'soft_brand_statement_or_reminder';
  }
  if (/\b(service|price|menu|policy)\b/.test(role)) {
    return hasServices ? (hasPrices ? 'service_price_or_policy_post' : 'service_spotlight_post') : 'aftercare_or_educational_post';
  }
  if (/\b(education|trust|aftercare|prep|care)\b/.test(role)) return 'aftercare_or_educational_post';
  if (/\b(trend|seasonal|holiday|colour|color)\b/.test(role)) return 'seasonal_or_trend_post';
  if (params.index === 0) return 'image_led_nail_work_post';
  if (params.index === params.total - 1) return hasAvailability ? 'availability_or_booking_post' : 'soft_brand_statement_or_reminder';
  return 'aftercare_or_educational_post';
}

function avoidUnsupportedAdvicePostType(params: {
  postType: string;
  role: string;
  memory: ParsedCampaignMemory;
  groundedAdvice: string;
}): string {
  if (params.postType !== 'aftercare_or_educational_post' || params.groundedAdvice.trim()) {
    return params.postType;
  }
  if (/\b(trend|seasonal|holiday|colour|color)\b/i.test(params.role)) {
    return 'seasonal_or_trend_post';
  }
  return params.memory.services.length > 0
    ? 'service_spotlight_post'
    : 'soft_brand_statement_or_reminder';
}

function buildWeeklyPostGoal(postType: string, memory: ParsedCampaignMemory): string {
  const service = memory.priorityService || memory.services[0]?.name || '';
  switch (postType) {
    case 'image_led_nail_work_post':
      return 'Show a real nail photo as the hero and turn recent work into booking confidence.';
    case 'availability_or_booking_post':
      return memory.booking.quiet_periods
        ? `Promote real availability: ${memory.booking.quiet_periods}.`
        : 'Make the booking route clear without inventing slots.';
    case 'aftercare_or_educational_post':
      return 'Share a helpful aftercare, prep, treatment, or trust-building note.';
    case 'service_price_or_policy_post':
      return service ? `Explain or promote the provided service details for ${service}.` : 'Explain a provided service or policy clearly.';
    case 'service_spotlight_post':
      return service ? `Spotlight ${service} without inventing a price.` : 'Spotlight a provided service without inventing details.';
    case 'testimonial_or_proof_post':
      return 'Use saved proof or review details only; if none exist, keep it as a recent-work proof post.';
    case 'seasonal_or_trend_post':
      return 'Use a seasonal or trend angle only when it fits the provided details or real nail photo.';
    default:
      return 'Keep the brand visible with a useful, safe weekly reminder.';
  }
}

function chooseVibeLayoutId(params: {
  vibe: VibePackContext;
  postType: string;
  fallbackLayoutId: string | null;
  index: number;
}): string {
  const map: Record<VibePackId, Record<string, string[]>> = {
    'minimal-luxe': {
      image_led_nail_work_post: ['photo', 'split'],
      availability_or_booking_post: ['split', 'photo'],
      aftercare_or_educational_post: ['quote', 'treatment'],
      service_price_or_policy_post: ['treatment', 'menu'],
      service_spotlight_post: ['treatment', 'photo'],
      testimonial_or_proof_post: ['proof', 'quote'],
      seasonal_or_trend_post: ['photo', 'split'],
      soft_brand_statement_or_reminder: ['quote', 'photo'],
    },
    'soft-pink-studio': {
      image_led_nail_work_post: ['photo', 'proof'],
      availability_or_booking_post: ['slots', 'photo'],
      aftercare_or_educational_post: ['treatment', 'checklist'],
      service_price_or_policy_post: ['menu', 'treatment'],
      service_spotlight_post: ['treatment', 'photo'],
      testimonial_or_proof_post: ['proof', 'photo'],
      seasonal_or_trend_post: ['photo', 'menu'],
      soft_brand_statement_or_reminder: ['notice', 'photo'],
    },
    'bold-glam': {
      image_led_nail_work_post: ['photo', 'promo'],
      availability_or_booking_post: ['promo', 'slots'],
      aftercare_or_educational_post: ['checklist', 'notice'],
      service_price_or_policy_post: ['voucher', 'promo'],
      service_spotlight_post: ['promo', 'photo'],
      testimonial_or_proof_post: ['proof', 'promo'],
      seasonal_or_trend_post: ['promo', 'photo'],
      soft_brand_statement_or_reminder: ['notice', 'photo'],
    },
    'clean-clinic': {
      image_led_nail_work_post: ['photo', 'proof'],
      availability_or_booking_post: ['slots', 'notice'],
      aftercare_or_educational_post: ['checklist', 'treatment'],
      service_price_or_policy_post: ['menu', 'treatment'],
      service_spotlight_post: ['treatment', 'menu'],
      testimonial_or_proof_post: ['proof', 'notice'],
      seasonal_or_trend_post: ['treatment', 'photo'],
      soft_brand_statement_or_reminder: ['notice', 'photo'],
    },
    unknown: {},
  };
  const options = map[params.vibe.id]?.[params.postType] ?? params.vibe.recommendedLayouts;
  const selected = options[params.index % Math.max(options.length, 1)];
  return selected || params.fallbackLayoutId || params.vibe.recommendedLayouts[0] || 'photo';
}

function replaceToggledLayoutId(layoutType: string, nextLayoutId: string, themeId: string | null): string {
  const spec = parseToggledLayoutType(layoutType);
  const resolvedTheme = themeId || spec?.theme || 'studio-minimal';
  return `toggled:${nextLayoutId}:${resolvedTheme}`;
}

function vibePreferredTags(vibe: VibePackContext, postType: string): string[] {
  const baseByVibe: Record<VibePackId, string[]> = {
    'minimal-luxe': ['minimal', 'soft', 'nail_closeup', 'nail_set'],
    'soft-pink-studio': ['soft', 'nail_set', 'hand_lifestyle', 'nail_art'],
    'bold-glam': ['bold', 'nail_art', 'nail_closeup', 'nail_set'],
    'clean-clinic': ['minimal', 'nail_closeup', 'nail_set', 'salon_interior'],
    unknown: [],
  };
  const byType = postType === 'availability_or_booking_post'
    ? ['salon_interior', 'hand_lifestyle', 'nail_set']
    : postType === 'aftercare_or_educational_post' || postType === 'service_price_or_policy_post'
      ? ['minimal', 'salon_interior', 'nail_set']
      : ['nail_closeup', 'nail_art', 'nail_set'];
  return mergePreferredTags(baseByVibe[vibe.id], byType);
}

function inferOwnerDetailsFromMemory(presetId: string, memory: ParsedCampaignMemory): string {
  const holidayService = memory.services.find((service) =>
    (service.seasonal_tags ?? []).some((tag) => tag.toLowerCase().includes('holiday')),
  );
  if (presetId === 'payday_booking_push') return memory.priorityService;
  if (presetId === 'pre_holiday_appointments') return holidayService?.name || memory.priorityService;
  if (presetId === 'client_results_to_bookings') {
    const proof = memory.proofPoints[0];
    return proof ? [proof.result, proof.service].filter(Boolean).join(' - ') : '';
  }
  if (presetId === 'price_increase_announcement') {
    const pricedService = memory.services.find((service) => service.price_from);
    return [memory.defaults.offer_expiry, pricedService?.name, pricedService?.price_from].filter(Boolean).join(' - ');
  }
  if (presetId === 'slow_week_filler') return memory.booking.quiet_periods || memory.priorityService;
  return memory.defaults.current_offer || memory.priorityService;
}

function extractOwnerPlanningDetails(context: string): string {
  const labelledDetails = context
    .split(/\n+/g)
    .map((line) => line.trim())
    .map((line) => {
      const match = line.match(/^(owner focus|owner notes|service focus|booking note|user detail|customer detail):\s*(.+)$/i);
      return match?.[2]?.trim() ?? '';
    })
    .filter(Boolean);
  return labelledDetails.join('\n');
}

function fallbackOwnerDetail(context: CampaignQualityContext): string {
  return firstText(
    context.currentOffer,
    ...context.ownerProvidedDetails.split(/\n+/g).map((line) => line.trim()),
  );
}

function qualityContextLines(context: CampaignQualityContext): string[] {
  return [
    `Brand: ${context.brandName}`,
    context.brandSummary ? `Brand summary: ${context.brandSummary}` : '',
    context.confirmedBrandIdentity,
    summarizeVibePackForPrompt(context.vibePack),
    `Tone: ${context.toneOfVoice}`,
    `Audience: ${context.audience}`,
    context.keyServices.length > 0 ? `Key services: ${context.keyServices.join(', ')}` : '',
    context.serviceMenuSummary ? `Structured service menu:\n${context.serviceMenuSummary}` : '',
    context.proofPointSummary ? `Saved proof points:\n${context.proofPointSummary}` : '',
    context.bookingLink ? `Booking link: ${context.bookingLink}` : '',
    context.defaultCta ? `Default booking CTA: ${context.defaultCta}` : '',
    context.mostProfitableService ? `Priority service: ${context.mostProfitableService}` : '',
    context.quietPeriods ? `Quiet periods to fill: ${context.quietPeriods}` : '',
    context.currentOffer ? `Current offer: ${context.currentOffer}` : '',
    context.preferredContentGoal ? `Preferred content goal: ${context.preferredContentGoal}` : '',
    context.groundedAdvice ? `Saved prep/aftercare/policy guidance:\n${context.groundedAdvice}` : '',
    context.opportunityTitle ? `Radar opportunity: ${context.opportunityTitle}` : '',
    context.opportunityWhy ? `Why this fits: ${context.opportunityWhy}` : '',
    context.opportunityAngle ? `Campaign angle: ${context.opportunityAngle}` : '',
    context.opportunityVisualDirection ? `Visual direction: ${context.opportunityVisualDirection}` : '',
    context.opportunityCaptionDirection ? `Caption direction: ${context.opportunityCaptionDirection}` : '',
    context.ownerProvidedDetails ? `Owner-provided details: ${context.ownerProvidedDetails}` : '',
    context.ownerContext ? `Extra owner context: ${context.ownerContext}` : '',
    context.postRoles.length > 0 ? `Post roles: ${context.postRoles.join(', ')}` : '',
  ].filter(Boolean);
}

function buildCampaignContextText(context: CampaignQualityContext): string {
  return qualityContextLines(context).join('\n');
}

function buildQualityPromptRules(context: CampaignQualityContext): string {
  const concreteDetails = [
    context.keyServices.length > 0 ? `services (${context.keyServices.join(', ')})` : '',
    context.currentOffer ? `current offer (${context.currentOffer})` : '',
    context.mostProfitableService ? `priority service (${context.mostProfitableService})` : '',
    context.quietPeriods ? `quiet slots (${context.quietPeriods})` : '',
    context.bookingLink ? `booking link (${context.bookingLink})` : '',
    context.defaultCta ? `default CTA (${context.defaultCta})` : '',
    context.ownerProvidedDetails ? `owner-provided details (${context.ownerProvidedDetails})` : '',
  ].filter(Boolean).join(', ');
  const avoidLine = context.avoidPhrases.length > 0
    ? `\n- Also avoid the user's banned phrases: ${context.avoidPhrases.map((phrase) => `"${phrase}"`).join(', ')}.`
    : '';
  const adviceLine = context.groundedAdvice
    ? `\n- Prep, aftercare, longevity, removal, infill, and product advice must use only facts stated in this saved guidance: ${context.groundedAdvice}`
    : '\n- No saved prep/aftercare/policy guidance is available. Do not give prep, aftercare, longevity, removal, infill, or product advice; use a service spotlight, photo-led post, or soft reminder instead.';

  return `

Publishable-output rules:
- Make the copy sound ready for a real beauty business to post today.
- Treat the confirmed Brand Identity as read-only context. Do not redefine colours, fonts, logo, layout family, photo mood, or brand vibe.
- Treat the selected vibe pack as authoritative for copy energy, layout choice, hierarchy, CTA intensity, and what to avoid.
- Write copy only. Do not generate layout code, CSS, HTML, image prompts, or one-off visual systems; Toggled's approved templates and renderer own final pixels.
- Use concrete business details${concreteDetails ? `: ${concreteDetails}` : ' when available'}.
- Preserve owner-provided details exactly when they are present. Do not replace them with generic campaign language.
- Keep on-image text short and designed: headers under 7 words, descriptions under 16 words, CTAs under 5 words.
- Vibe pack copy rules: ${context.vibePack.copyRules.length ? context.vibePack.copyRules.join(' ') : 'Follow the saved BrandCard tone and avoid list.'}
- Vibe pack layout rules: ${context.vibePack.layoutRules.length ? context.vibePack.layoutRules.join(' ') : 'Use the selected BrandCard layout family.'}
- Avoid generic filler phrases: "stops the scroll", "ready to make a statement", "dive into", "your best look yet", "quality you can trust", "book now before it's gone", unless that exact phrase appears in the voice sample.
- Never expose planning labels or prompt fields such as "fill quiet slots", "content focus", "preferred content goal", "copy_goal", or "content_type" in user-facing copy.
- Give each post meaningfully different copy; do not repeat or lightly paraphrase another post's caption.
- Do not invent prices, dates, discounts, awards, client names, or availability.
- If this is a Radar opportunity, follow its campaign angle, visual direction, and caption direction before the generic preset description.${adviceLine}${avoidLine}`.trimEnd();
}

function mergePreferredTags(...groups: Array<string[] | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const group of groups) {
    for (const tag of group ?? []) {
      const normalised = tag.toLowerCase().trim();
      if (!normalised || seen.has(normalised)) continue;
      seen.add(normalised);
      out.push(normalised);
    }
  }
  return out;
}

function opportunityPreferredTags(context: CampaignQualityContext, role: string): string[] {
  const haystack = [
    context.presetId,
    context.presetIntent,
    context.opportunityTitle,
    context.opportunityAngle,
    context.opportunityVisualDirection,
    context.opportunityCaptionDirection,
    role,
  ].join(' ').toLowerCase();

  if (/\b(proof|transformation|before|after|portfolio|recent work|show work|client|results?)\b/.test(haystack)) {
    return ['nail_art', 'nail_closeup', 'nail_set', 'bold'];
  }
  if (/\b(quiet|slot|availability|appointment|booking|bookings|last.minute|payday)\b/.test(haystack)) {
    return ['salon_interior', 'nail_set', 'hand_lifestyle', 'bold'];
  }
  if (/\b(service|treatment|launch|new|offer|profitable|promote)\b/.test(haystack)) {
    return ['nail_art', 'nail_set', 'salon_interior', 'hand_lifestyle'];
  }
  if (/\b(summer|holiday|bridal|wedding|christmas|autumn|season|colour|color|trend)\b/.test(haystack)) {
    return ['soft', 'nail_set', 'hand_lifestyle', 'nail_art'];
  }
  return [];
}

function inferFallbackIntent(context: CampaignQualityContext): string {
  const haystack = [
    context.presetId,
    context.presetIntent,
    context.opportunityTitle,
    context.opportunityAngle,
    context.opportunityWhy,
  ].join(' ').toLowerCase();

  if (/\b(pre.holiday|holiday prep|travel|vacation|summer prep)\b/.test(haystack)) {
    return 'pre_holiday';
  }
  if (/\b(quiet|slot|availability|appointment|booking|fill_empty_slots|last.minute)\b/.test(haystack)) {
    return 'fill_empty_slots';
  }
  if (/\b(show|proof|transformation|portfolio|recent work|client|results?)\b/.test(haystack)) {
    return 'show_work';
  }
  if (/\b(launch|new treatment|new service)\b/.test(haystack)) {
    return 'launch';
  }
  if (/\b(promote|service|offer|profitable|payday)\b/.test(haystack)) {
    return 'promote_service';
  }
  if (/\b(summer|holiday|bridal|wedding|christmas|autumn|season|trend|colour|color)\b/.test(haystack)) {
    return 'seasonal';
  }
  return 'business_essentials';
}

function buildFallbackCaptionForIntent(
  context: CampaignQualityContext,
  creative: { role: string; header_text: string; description_text: string; cta_text: string },
): string {
  const service = context.mostProfitableService || context.keyServices[0] || 'your next treatment';
  const offer = fallbackOwnerDetail(context);
  const quiet = context.quietPeriods;
  const angle = context.opportunityAngle || creative.description_text || context.presetTitle;
  const cta = context.defaultCta || creative.cta_text || 'Book your slot';
  const bookingLine = context.bookingLink ? `Booking link: ${context.bookingLink}` : '';
  const proofLine = context.proofPointSummary.split('\n')[0] || '';

  switch (inferFallbackIntent(context)) {
    case 'fill_empty_slots':
      return [
        quiet ? `A few quieter slots need the right clients: ${quiet}.` : 'A few quieter slots are ready to fill.',
        offer ? `Available now: ${offer}.` : `${service} appointments are open to book.`,
        cta,
        bookingLine,
      ].join('\n\n');
    case 'pre_holiday':
      return [
        creative.header_text || 'Before you go away',
        offer
          ? `${offer}.`
          : `${service === 'your next treatment'
              ? 'BIAB refreshes, gel toes, brows, lashes, or low-maintenance colour are worth booking before clients travel'
              : `${service} is worth booking before clients travel`
            }.`,
        'Make the booking step clear before the suitcase is packed.',
        cta,
        bookingLine,
      ].join('\n\n');
    case 'promote_service':
      return [
        `${service} deserves the spotlight.`,
        offer ? `Current offer: ${offer}.` : angle,
        cta,
        bookingLine,
      ].join('\n\n');
    case 'show_work':
      return [
        creative.header_text || 'Recent work worth showing',
        proofLine || 'Use this post to turn real client results into booking confidence.',
        cta,
        bookingLine,
      ].join('\n\n');
    case 'launch':
      return [
        creative.header_text || `New: ${service}`,
        offer || angle,
        cta,
        bookingLine,
      ].join('\n\n');
    case 'seasonal':
      return [
        creative.header_text || context.opportunityTitle || context.presetTitle,
        angle,
        cta,
      ].join('\n\n');
    default:
      return [
        creative.header_text || context.brandName,
        creative.description_text || angle,
        cta,
      ].filter(Boolean).join('\n\n');
  }
}

function containsGenericMarketingFiller(text: string): boolean {
  const normalised = text.toLowerCase();
  return [
    /stops? the scroll/,
    /ready to make a statement/,
    /\bdive into\b/,
    /your best look yet/,
    /quality you can trust/,
    /let your .* tell (the|your) story/,
    /step into (vibrancy|confidence|beauty|your glow)/,
    /someone'?s luck is about to change/,
    /look no further/,
    /elevate your (look|style|beauty|brand)/,
    /elevate your nail game/,
    /get inspired/,
    /\bembrace (the )?/,
    /as conscious as it is colo(u)?rful/,
    /holiday spirit/,
    /festive vibes/,
    /vibes rolling/,
    /don.?t wait/,
    /don.?t forget/,
    /\bon point\b/,
    /jet off/,
    /ready for adventure/,
    /next getaway/,
    /beauty prep worth booking/,
    /\bbeauty prep\b/,
  ].some((pattern) => pattern.test(normalised));
}

function fallbackIfGeneric(text: string, fallback: string): string {
  const trimmed = text.trim();
  if (!trimmed || containsGenericMarketingFiller(trimmed)) return fallback.trim();
  return trimmed;
}

function containsSignificantDetail(text: string, detail: string): boolean {
  const detailTokens = detail
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((token) => token.trim())
    .filter((token) => token.length >= 4 && ![
      'book',
      'before',
      'link',
      'bio',
      'with',
      'from',
      'this',
      'that',
      'your',
      'holiday',
      'holidays',
      'travel',
      'travelling',
      'prep',
      'appointment',
      'appointments',
      'booking',
    ].includes(token));
  if (detailTokens.length === 0) return true;
  const normalisedText = text.toLowerCase();
  return detailTokens.some((token) => normalisedText.includes(token));
}

function fallbackIfGenericOrMissingDetail(text: string, fallback: string, requiredDetail: string): string {
  const guarded = fallbackIfGeneric(text, fallback);
  if (requiredDetail.trim() && !containsSignificantDetail(guarded, requiredDetail)) return fallback.trim();
  return guarded;
}

function hasConcreteBeautyDetail(text: string): boolean {
  return /\b(biab|gel|toes|brows?|lashes?|nails?|manicure|pedicure|colour|color|balayage|treatment|voucher|price|payday|appointment|booking|slots?)\b/i
    .test(text);
}

function chooseCreativeCaption(
  aiCaption: string,
  fallbackCaption: string,
  requiredDetail: string,
  context: CampaignQualityContext,
): { text: string; source: 'ai' | 'rejected_ai_fallback' | 'deterministic_fallback' } {
  const trimmedAi = aiCaption.trim();
  if (!trimmedAi) {
    return { text: fallbackCaption.trim(), source: 'deterministic_fallback' };
  }

  const guarded = fallbackIfGenericOrMissingDetail(trimmedAi, fallbackCaption, requiredDetail);
  if (guarded.trim() !== trimmedAi) {
    return { text: guarded.trim(), source: 'rejected_ai_fallback' };
  }

  if (inferFallbackIntent(context) === 'pre_holiday' && !hasConcreteBeautyDetail(trimmedAi)) {
    return { text: fallbackCaption.trim(), source: 'rejected_ai_fallback' };
  }

  const lowerCaption = trimmedAi.toLowerCase();
  if (context.avoidPhrases.some((phrase) => phrase.trim() && lowerCaption.includes(phrase.trim().toLowerCase()))) {
    return { text: fallbackCaption.trim(), source: 'rejected_ai_fallback' };
  }

  return { text: trimmedAi, source: 'ai' };
}

// Industry-specific defaults for v2 campaigns
// Matches src/config/industryConfigs.ts
const INDUSTRY_CONFIGS: Record<string, IndustryConfig> = {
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
const CAMPAIGN_PRESETS: Record<string, CampaignPresetDefinition> = {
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
const CAMPAIGN_THEMES: Record<string, CampaignThemeDefinition> = {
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
function resolveBrandImages(
  brandSettings: Record<string, unknown>,
  brandAssets?: Record<string, unknown> | null,
  brandDna?: Record<string, unknown> | null,
): string[] {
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

function resolveVisualRecipeId(visualWorldId: unknown, layoutId: string): string | undefined {
  if (visualWorldId !== 'y2k_webcore') return undefined;
  const recipes: Record<string, string> = {
    photo: 'y2k_magazine_cover_photo',
    proof: 'y2k_inspo_photo_poster',
    promo: 'y2k_pixel_promo_card',
    slots: 'y2k_slot_drop_board',
    treatment: 'y2k_treatment_zine_card',
    notice: 'y2k_notice_panel',
    checklist: 'y2k_notice_panel',
    voucher: 'y2k_pixel_promo_card',
    menu: 'y2k_notice_panel',
  };
  return recipes[layoutId];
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
    const opportunityId =
      typeof body?.opportunityId === 'string' ? body.opportunityId.trim().slice(0, 100) : '';
    const offerDetails = typeof body?.offerDetails === 'string' ? body.offerDetails.trim().slice(0, 500) : '';
    const campaignContext = typeof body?.campaignContext === 'string' ? body.campaignContext.trim().slice(0, 500) : '';
    const industry = typeof body?.industry === 'string' ? body.industry.trim().slice(0, 50) : 'general';
    const templatesVersion = body?.templatesVersion === 'v2' ? 'v2' : 'v1';

    console.log('[generate-campaign] Request:', { workspaceId, type, presetId, opportunityId, offerDetails, campaignContext, industry, templatesVersion });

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

    let opportunity: Record<string, unknown> | null = null;
    if (opportunityId) {
      validateUUID(opportunityId, 'opportunityId');
      const { data: opportunityRow, error: opportunityError } = await supabase
        .from('workspace_campaign_opportunities')
        .select('id, title, source_type, why_this_fits, recommended_reason, target_intent_key, concept_angle, visual_direction, caption_direction, status')
        .eq('id', opportunityId)
        .eq('workspace_id', workspaceId)
        .maybeSingle();
      if (opportunityError) {
        throw new Error(`Failed to load campaign opportunity: ${opportunityError.message}`);
      }
      if (!opportunityRow) {
        throw new Error('Campaign opportunity not found for workspace');
      }
      opportunity = opportunityRow as Record<string, unknown>;
    }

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

    // Voice sample: the single most powerful style signal. When present it overrides
    // all description-based tone instructions — few-shot beats description every time.
    const voiceSample = typeof (brandSettings as { voice_sample?: unknown }).voice_sample === 'string'
      ? ((brandSettings as { voice_sample: string }).voice_sample).trim()
      : '';

    const voiceGuideSection = voiceSample
      ? `\n\nVOICE SAMPLE (highest priority): Write ALL copy in EXACTLY this style — match the vocabulary, sentence length, energy, emoji usage, and personality:\n"${voiceSample}"\nDo NOT default to generic marketing language. Mirror this voice precisely.`
      : '';

    const opportunityContext = opportunity
      ? [
          `Opportunity: ${String(opportunity.title ?? '').trim()}`,
          typeof opportunity.why_this_fits === 'string' && opportunity.why_this_fits.trim()
            ? `Why this fits: ${opportunity.why_this_fits.trim()}`
            : '',
          typeof opportunity.recommended_reason === 'string' && opportunity.recommended_reason.trim()
            ? `Recommended reason: ${opportunity.recommended_reason.trim()}`
            : '',
          typeof opportunity.concept_angle === 'string' && opportunity.concept_angle.trim()
            ? `Campaign angle: ${opportunity.concept_angle.trim()}`
            : '',
          typeof opportunity.visual_direction === 'string' && opportunity.visual_direction.trim()
            ? `Visual direction: ${opportunity.visual_direction.trim()}`
            : '',
          typeof opportunity.caption_direction === 'string' && opportunity.caption_direction.trim()
            ? `Caption direction: ${opportunity.caption_direction.trim()}`
            : '',
        ].filter(Boolean).join('\n')
      : '';

    let combinedCampaignContext = [opportunityContext, campaignContext].filter(Boolean).join('\n\n');

    const contextSection = combinedCampaignContext
      ? `\n\nExtra campaign context provided by the business owner (use this to personalise copy):\n"${combinedCampaignContext}"`
      : '';

    let campaignBrandVoiceAppendix = `\n\nAuthoritative brand context (always follow for on-image copy):${voiceGuideSection}
- Tone of voice: ${campaignToneOfVoice}
- Target audience: ${campaignAudience}
- Brand summary: ${String(brandSettings.summary || 'N/A').trim()}${campaignExamplesSection}${contextSection}`;

    // Fetch brand assets (scraped website images + compiled brand theme).
    // Weekly packs require the canonical confirmed BrandCard. If the additive
    // migration is not present yet, keep older presets usable but fail weekly
    // generation explicitly instead of silently falling back to legacy style.
    let brandCardColumnMissing = false;
    let brandAssets: Record<string, unknown> | null = null;
    let brandAssetsError: { message: string } | null = null;
    const brandAssetsResult = await supabase
      .from('brand_assets')
      .select('images, image_tags, image_tags_v2, style_reference_active_urls, brand_card, brand_card_confirmed_at')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandAssetsResult.error) {
      const message = brandAssetsResult.error.message ?? '';
      brandCardColumnMissing = message.toLowerCase().includes('brand_card_confirmed_at');
      if (brandCardColumnMissing) {
        const fallbackResult = await supabase
          .from('brand_assets')
          .select('images, image_tags, image_tags_v2, brand_card')
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        brandAssets = (fallbackResult.data as Record<string, unknown> | null) ?? null;
        brandAssetsError = fallbackResult.error ? { message: fallbackResult.error.message } : null;
      } else {
        brandAssetsError = { message };
      }
    } else {
      brandAssets = (brandAssetsResult.data as Record<string, unknown> | null) ?? null;
    }

    if (brandAssetsError) {
      console.warn('[generate-campaign] brand_assets query failed:', brandAssetsError.message);
    } else {
      console.log(
        `[generate-campaign] brand_assets loaded — images: ${Array.isArray(brandAssets?.images) ? brandAssets.images.length : 'null'}, tags: ${Array.isArray((brandAssets as { image_tags?: unknown })?.image_tags) ? (brandAssets as { image_tags: unknown[] }).image_tags.length : 'null'}, brand_card_confirmed_at: ${typeof brandAssets?.brand_card_confirmed_at === 'string' ? 'present' : 'missing'}`,
      );
    }

    const weeklyBrandReadiness = assertWeeklyBrandReadiness({
      presetId,
      brandAssets,
      brandCardColumnMissing,
    });
    const confirmedBrandCard = weeklyBrandReadiness?.brandCard ?? null;
    let activeBrandCard = confirmedBrandCard;

    let campaignBrandOverrides: Record<string, unknown> | undefined;
    if (confirmedBrandCard) {
      // Weekly packs are gated on an explicitly confirmed BrandCard, so their
      // rendered templates must use that same identity even while Phase A keeps
      // the global brand_source flag on legacy for rollback/parity work.
      campaignBrandOverrides = brandCardToBrandOverrides(confirmedBrandCard, {
        harmonizeImagesEnabled: brandSettings.harmonize_images_enabled === true,
      });
      console.log('[generate-campaign] weekly brand overrides loaded from confirmed brand_card');
      console.log('[generate-campaign] weekly identity branch', {
        workspace_id: workspaceId,
        preset_id: presetId,
        identity_source: 'brand_card',
        brand_card_confirmed: true,
        style_reference_key_match: weeklyBrandReadiness?.styleReferenceKeyMatch === true,
        style_reference_match_mode: weeklyBrandReadiness?.styleReferenceKeyMatch === true ? 'canonical_key' : 'url_fallback',
        usable_work_photo_count: weeklyBrandReadiness?.usableWorkPhotoCount ?? 0,
      });
    } else {
      const identity = await resolveBrandOverridesForWorkspace({
        supabase,
        workspaceId,
        brandSettings: brandSettings as Record<string, unknown>,
        brandAssets: brandAssets as Record<string, unknown> | null,
        legacyProfileToOverrides: generatedThemeToBrandOverrides,
      });
      if (Object.keys(identity.brandOverrides).length > 0) {
        campaignBrandOverrides = identity.brandOverrides;
        activeBrandCard = identity.brandCard;
        console.log(`[generate-campaign] brand overrides loaded from ${identity.brandSource}`);
      }
    }
    const confirmedBrandIdentitySummary = summarizeConfirmedBrandIdentity(activeBrandCard);
    const activeVibePack = readVibePackContext(activeBrandCard);
    const confirmedBrandName = firstText(
      activeBrandCard?.brandName,
      brandSettings.brand_name,
      brandSettings.business_name,
      'Brand',
    );
    const confirmedBrandLogoUrl = firstText(activeBrandCard?.logoUrl, brandSettings.logo_url);
    const confirmedBrandFontFamily = firstText(
      campaignBrandOverrides?.fontFamily,
      brandSettings.font_family,
      'Poppins',
    );
    const confirmedBrandThemeId = activeBrandCard
      ? layoutFamilyToToggledThemeId(activeBrandCard.preferredLayoutStyle)
      : null;
    const brandLayoutLibrary = BRAND_LAYOUT_LIBRARY_GENERATION_ENABLED && activeBrandCard
      ? parseBrandLayoutLibraryForGeneration(activeBrandCard)
      : null;
    if (BRAND_LAYOUT_LIBRARY_GENERATION_ENABLED) {
      console.log('[generate-campaign] Brand Layout Library generation enabled:', {
        hasActiveBrandCard: Boolean(activeBrandCard),
        approvedValidLayoutCount: brandLayoutLibrary?.layouts.length ?? 0,
      });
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
    let dbDefinition: CampaignDefinitionRow | null = null;
    let dbDefinitionPrompt: string | null = null;

    try {
      const { data: definition, error: definitionError } = await supabase
        .from('campaign_definitions')
        .select('id, title, description, category, creatives, ai_prompt, creative_direction, intent_key')
        .eq('id', presetId)
        .maybeSingle();

      if (definitionError) {
        console.warn('[generate-campaign] campaign_definitions query failed:', definitionError.message);
      }

      if (definition) {
        dbDefinition = definition as CampaignDefinitionRow;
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
    const fallbackExecutionPreset = CAMPAIGN_PRESETS.business_essentials;

    if (!hardcodedPreset && !dbDefinition) {
      throw new Error('Preset not found');
    }

    // Base preset comes from hardcoded config (for now), but DB can override
    // metadata and creatives.
    const dbCreatives = Array.isArray(dbDefinition?.creatives)
      ? dbDefinition.creatives.filter(
          (creative): creative is CampaignCreativeTemplate =>
            creative !== null && typeof creative === 'object' && !Array.isArray(creative),
        )
      : null;
    const dbHasExecutableCreatives = (dbCreatives?.length ?? 0) > 0;
    const hardcodedHasExecutableCreatives = (hardcodedPreset?.creatives?.length ?? 0) > 0;
    const executionCreatives = dbHasExecutableCreatives
      ? dbCreatives!
      : hardcodedHasExecutableCreatives
        ? hardcodedPreset!.creatives!
        : fallbackExecutionPreset?.creatives ?? [];
    const executionThemeId = hardcodedPreset?.themeId ??
      (!dbHasExecutableCreatives && !hardcodedHasExecutableCreatives ? fallbackExecutionPreset?.themeId : undefined);
    const preset = {
      id: dbDefinition?.id ?? hardcodedPreset?.id ?? presetId,
      title: dbDefinition?.title ?? hardcodedPreset?.title ?? 'Campaign',
      description: dbDefinition?.description ?? hardcodedPreset?.description ?? '',
      category: dbDefinition?.category ?? hardcodedPreset?.category ?? 'evergreen',
      creatives: executionCreatives,
      // Preserve existing themeId flag so legacy flow still works when needed
      themeId: executionThemeId,
    };

    if (preset.creatives.length === 0) {
      throw new Error(`Preset ${presetId} has no creative templates available`);
    }

    const trimmedCreativeDirection =
      typeof dbDefinition?.creative_direction === 'string'
        ? dbDefinition.creative_direction.trim()
        : '';
    const creativeDirection = trimmedCreativeDirection.length > 0 ? trimmedCreativeDirection : null;
    const opportunityTitle =
      typeof opportunity?.title === 'string' && opportunity.title.trim()
        ? opportunity.title.trim()
        : null;
    const opportunityAngle =
      typeof opportunity?.concept_angle === 'string' && opportunity.concept_angle.trim()
        ? opportunity.concept_angle.trim()
        : null;
    const opportunityVisualDirection =
      typeof opportunity?.visual_direction === 'string' && opportunity.visual_direction.trim()
        ? opportunity.visual_direction.trim()
        : null;
    const opportunityCaptionDirection =
      typeof opportunity?.caption_direction === 'string' && opportunity.caption_direction.trim()
        ? opportunity.caption_direction.trim()
        : null;
    const opportunityWhy =
      typeof opportunity?.recommended_reason === 'string' && opportunity.recommended_reason.trim()
        ? opportunity.recommended_reason.trim()
        : typeof opportunity?.why_this_fits === 'string' && opportunity.why_this_fits.trim()
          ? opportunity.why_this_fits.trim()
          : null;
    const effectiveCampaignTitle = opportunityTitle || preset.title;
    const effectiveCampaignDescription = opportunityAngle || preset.description;
    const effectiveCreativeDirection = [
      creativeDirection,
      opportunityWhy ? `Why this fits: ${opportunityWhy}` : '',
      opportunityAngle ? `Campaign angle: ${opportunityAngle}` : '',
      opportunityVisualDirection ? `Visual direction: ${opportunityVisualDirection}` : '',
      opportunityCaptionDirection ? `Caption direction: ${opportunityCaptionDirection}` : '',
    ].filter(Boolean).join('\n') || null;

    const postRoles = Array.isArray(preset.creatives)
      ? preset.creatives
          .map((creative: Record<string, unknown>) => firstText(creative.role))
          .filter(Boolean)
      : [];
    const campaignMemory = parseCampaignMemory(brandSettings as Record<string, unknown>);
    const inferredMemoryDetailsRaw = inferOwnerDetailsFromMemory(presetId, campaignMemory);
    const inferredMemoryDetails = isOnlyInternalPlanningValue(inferredMemoryDetailsRaw) ? '' : inferredMemoryDetailsRaw;
    const ownerPlanningDetailsRaw = extractOwnerPlanningDetails(campaignContext);
    const ownerPlanningDetails = isOnlyInternalPlanningValue(ownerPlanningDetailsRaw) ? '' : ownerPlanningDetailsRaw;
    const concreteOfferDetails = isOnlyInternalPlanningValue(offerDetails) ? '' : offerDetails;
    const ownerProvidedDetails = [
      concreteOfferDetails,
      ownerPlanningDetails,
      concreteOfferDetails || ownerPlanningDetails ? '' : inferredMemoryDetails,
    ]
      .filter(Boolean)
      .join('\n');
    const currentOffer = firstText(
      isOnlyInternalPlanningValue(campaignMemory.defaults.current_offer) ? '' : campaignMemory.defaults.current_offer,
      concreteOfferDetails,
    );
    const groundedAdvice = selectGroundedAdviceContext([
      ...(campaignMemory.defaults.must_mention ?? []),
      campaignMemory.booking.lead_time ? `Booking lead time: ${campaignMemory.booking.lead_time}` : '',
      ...campaignMemory.services.flatMap((service) => [service.description, service.best_for]),
      ...campaignMemory.proofPoints.flatMap((point) => [point.result, point.notes]),
      currentOffer,
      concreteOfferDetails,
      ownerPlanningDetails,
      campaignContext,
    ]);
    const qualityContext: CampaignQualityContext = {
      brandName: confirmedBrandName,
      brandSummary: firstText(brandSettings.summary, brandSettings.brand_summary, brandSettings.description),
      confirmedBrandIdentity: confirmedBrandIdentitySummary,
      toneOfVoice: campaignToneOfVoice,
      audience: campaignAudience,
      voiceSample,
      keyServices: campaignMemory.services.length > 0
        ? campaignMemory.services.map((service) => service.name)
        : normaliseTextArray((brandSettings as { key_services?: unknown }).key_services),
      serviceMenuSummary: serviceSummary(campaignMemory.services),
      proofPointSummary: proofSummary(campaignMemory.proofPoints),
      vibePack: activeVibePack,
      bookingLink: campaignMemory.booking.booking_link || '',
      defaultCta: campaignMemory.booking.default_cta || campaignMemory.booking.preferred_booking_method || '',
      avoidPhrases: campaignMemory.defaults.avoid_phrases ?? [],
      mostProfitableService: campaignMemory.priorityService,
      quietPeriods: campaignMemory.booking.quiet_periods || '',
      currentOffer,
      preferredContentGoal: campaignMemory.defaults.preferred_goal || '',
      opportunityTitle: opportunityTitle ?? '',
      opportunityWhy: opportunityWhy ?? '',
      opportunityAngle: opportunityAngle ?? '',
      opportunityVisualDirection: opportunityVisualDirection ?? '',
      opportunityCaptionDirection: opportunityCaptionDirection ?? '',
      opportunitySourceType: firstText(opportunity?.source_type),
      presetId,
      presetTitle: preset.title,
      presetIntent: firstText(opportunity?.target_intent_key, dbDefinition?.intent_key, preset.category),
      postRoles,
      ownerContext: campaignContext,
      ownerProvidedDetails,
      groundedAdvice,
    };

    const primaryService = campaignMemory.services.find((service) => service.name === campaignMemory.priorityService)
      ?? campaignMemory.services[0];
    const weeklyFallbackContext: WeeklyFallbackContext = {
      brandName: qualityContext.brandName,
      serviceName: primaryService?.name || qualityContext.mostProfitableService || qualityContext.keyServices[0] || '',
      servicePrice: primaryService?.price_from || '',
      quietPeriods: qualityContext.quietPeriods,
      bookingLink: qualityContext.bookingLink,
      defaultCta: qualityContext.defaultCta,
      currentOffer: qualityContext.currentOffer,
      proofPoint: campaignMemory.proofPoints[0]?.result || '',
      groundedAdvice: qualityContext.groundedAdvice,
    };
    const isVibeWeeklyPack = Boolean(activeBrandCard && isWeeklyPackPreset(presetId));

    combinedCampaignContext = buildCampaignContextText(qualityContext);
    const requiredOwnerDetails = qualityContext.ownerProvidedDetails;
    campaignBrandVoiceAppendix = `\n\nAuthoritative campaign quality context (highest priority for on-image copy):${voiceGuideSection}
${combinedCampaignContext}${campaignExamplesSection}
${buildQualityPromptRules(qualityContext)}`;

    console.log('[generate-campaign] Using effective preset:', preset.title);

    // Build campaign prompt for social_copy (separate from AI on-image copy)
    const campaignPrompt = offerDetails 
      ? `preset:${presetId} | offer: ${offerDetails}`
      : `preset:${presetId}`;

    const rawBrandLabel = confirmedBrandName;
    const instagramHashtag = (rawBrandLabel || 'brand').toLowerCase().replace(/\s+/g, '');
    const firstWeeklyRole = firstText(preset.creatives[0]?.role) || 'campaign_post';
    const firstWeeklyPostType = isVibeWeeklyPack
      ? avoidUnsupportedAdvicePostType({
          postType: inferWeeklyPostType({
            role: firstWeeklyRole,
            index: 0,
            total: preset.creatives.length,
            memory: campaignMemory,
          }),
          role: firstWeeklyRole,
          memory: campaignMemory,
          groundedAdvice: qualityContext.groundedAdvice,
        })
      : 'campaign_post';
    const weeklySocialFallback = isVibeWeeklyPack
      ? buildWeeklyFallbackCopy({
          postType: firstWeeklyPostType,
          role: firstWeeklyRole,
          header: effectiveCampaignTitle,
          description: effectiveCampaignDescription,
          cta: qualityContext.currentOffer ? 'Message to book' : 'Book your slot',
        }, weeklyFallbackContext, 0).caption
      : '';

    // Generate social copy — AI-written when a voice sample or API key is available,
    // hardcoded template as fallback so campaign creation never fails.
    const buildFallbackSocialCopy = () => [
      {
        id: crypto.randomUUID(),
        platform: 'instagram',
        variant: 'short',
        text: `${isVibeWeeklyPack
          ? weeklySocialFallback
          : buildFallbackCaptionForIntent(qualityContext, {
              role: 'instagram',
              header_text: effectiveCampaignTitle,
              description_text: effectiveCampaignDescription,
              cta_text: qualityContext.currentOffer ? 'Message to book' : 'Book your slot',
            })}\n\n#${instagramHashtag}`,
      },
      {
        id: crypto.randomUUID(),
        platform: 'facebook',
        variant: 'long',
        text: isVibeWeeklyPack
          ? weeklySocialFallback
          : buildFallbackCaptionForIntent(qualityContext, {
              role: 'facebook',
              header_text: effectiveCampaignTitle,
              description_text: effectiveCampaignDescription,
              cta_text: qualityContext.currentOffer ? 'Message to book' : 'Book your slot',
            }),
      },
    ];

    let socialCopy = buildFallbackSocialCopy();

    const socialCopyApiKey = Deno.env.get('OPENAI_API_KEY');
    if (socialCopyApiKey) {
      try {
        const socialCopyPrompt = `You are a social media copywriter for ${qualityContext.brandName || 'a beauty brand'}.
${voiceSample
  ? `VOICE SAMPLE — Write in EXACTLY this style (match vocabulary, emojis, sentence length, energy, punctuation):\n"${voiceSample}"\n`
  : `Tone of voice: ${campaignToneOfVoice}\n`}Campaign: ${effectiveCampaignTitle}
Campaign quality context:
${combinedCampaignContext}
Audience: ${campaignAudience}
Instagram handle: @${instagramHashtag}

Write two captions for this campaign:
1. Instagram: 1–2 short paragraphs + line break + 4–7 relevant hashtags. Match the voice sample exactly.
2. Facebook: slightly longer version (2–4 short paragraphs), no hashtags.

Rules:
- Use at least one concrete business detail from the context when available.
- Follow the Radar opportunity angle if present.
- Avoid generic filler phrases: "stops the scroll", "ready to make a statement", "dive into", "your best look yet", "quality you can trust".
- Do not invent prices, discounts, dates, availability, or client names.
- Give a clear booking/enquiry CTA when the campaign is booking, service, launch, or availability focused.

Return ONLY valid JSON — no markdown, no extra text:
{"instagram": "...", "facebook": "..."}`;

        const rawSocial = await callAnthropic({
          userMessage: socialCopyPrompt,
          apiKey: socialCopyApiKey,
          model: 'gpt-4o-mini',
          temperature: 0.85,
          maxTokens: 400,
        });

        if (rawSocial) {
          const cleaned = rawSocial.replace(/```json?\s*/g, '').replace(/```/g, '').trim();
          const parsed = asObject(JSON.parse(cleaned) as unknown);
          const instagramCopy = firstText(parsed.instagram);
          const facebookCopy = firstText(parsed.facebook);
          if (instagramCopy || facebookCopy) {
            const fallbackInstagram = socialCopy[0].text;
            const fallbackFacebook = socialCopy[1].text;
            const guardedInstagram = fallbackIfGenericOrMissingDetail(instagramCopy, fallbackInstagram, requiredOwnerDetails);
            const guardedFacebook = fallbackIfGenericOrMissingDetail(facebookCopy, fallbackFacebook, requiredOwnerDetails);
            socialCopy = [
              {
                id: crypto.randomUUID(),
                platform: 'instagram',
                variant: 'short',
                text: isVibeWeeklyPack
                  ? resolveWeeklyCopyText(guardedInstagram, fallbackInstagram, { groundedAdvice: qualityContext.groundedAdvice }).text
                  : guardedInstagram,
              },
              {
                id: crypto.randomUUID(),
                platform: 'facebook',
                variant: 'long',
                text: isVibeWeeklyPack
                  ? resolveWeeklyCopyText(guardedFacebook, fallbackFacebook, { groundedAdvice: qualityContext.groundedAdvice }).text
                  : guardedFacebook,
              },
            ];
            console.log('[generate-campaign] AI social copy generated');
          }
        }
      } catch (socialErr: unknown) {
        const msg = socialErr instanceof Error ? socialErr.message : 'Unknown error';
        console.warn('[generate-campaign] AI social copy failed, using fallback:', msg);
      }
    }

    // Create campaign record with social copy, industry, and templates version
    const campaignInsert: Record<string, unknown> = {
      workspace_id: workspaceId,
      title: effectiveCampaignTitle,
      description: effectiveCampaignDescription,
      prompt: campaignPrompt,
      campaign_type: 'preset',
      preset_id: presetId,
      social_copy: socialCopy,
      industry: industry,
      templates_version: templatesVersion,
      creative_direction: effectiveCreativeDirection,
      offer_details: offerDetails || null,
      campaign_context: combinedCampaignContext || null,
    };

    // Radar metadata is optional. The canonical weekly flow does not need the
    // opportunities schema, so only send these columns for an actual Radar run.
    if (opportunityId) {
      campaignInsert.opportunity_id = opportunityId;
      campaignInsert.campaign_angle = opportunityAngle;
      campaignInsert.trend_context = opportunityWhy;
    }
    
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

    if (opportunityId) {
      const { error: opportunityUpdateError } = await supabase
        .from('workspace_campaign_opportunities')
        .update({
          status: 'generated',
          generated_campaign_id: campaign.id,
        })
        .eq('id', opportunityId)
        .eq('workspace_id', workspaceId);
      if (opportunityUpdateError) {
        console.warn('[generate-campaign] Failed to mark opportunity generated:', opportunityUpdateError.message);
      }
    }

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
    const executableDbPrompt =
      dbHasExecutableCreatives && dbDefinitionPrompt && dbDefinitionPrompt.trim().toLowerCase() !== 'coming soon.'
        ? dbDefinitionPrompt
        : null;
    const promptTemplate = executableDbPrompt ?? legacyTheme?.aiPrompt ?? null;
    const isThemedPreset = !!promptTemplate;

    // Resolve brand images for themed campaigns (tag-ordered brand_assets first, then DNA/settings)
    let brandImages: string[] = [];
    let imagePool: string[] = [];
    let urlToTagsForCampaign = new Map<string, string[]>();
    let campaignImagePickState = createCampaignImagePickState();

    if (isThemedPreset) {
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
      const weeklyWorkPhotoOnly = Boolean(confirmedBrandCard);
      const assetPool = weeklyWorkPhotoOnly
        ? filterUsableWorkPhotoAssets(
            normalizedAssetImages,
            alignedAssetTags,
            imageTagsV2Raw,
          )
        : augmentBrandAssetsWithPlaceholders(
            normalizedAssetImages,
            alignedAssetTags,
            imageTagsV2Raw,
          );
      const resolved = weeklyWorkPhotoOnly ? [] : resolveBrandImages(brandSettings, brandAssets, brandDna);
      if (normalizedAssetImages.length === 0 && rawTagCount > 0) {
        console.warn(
          '[generate-campaign] brand_assets.image_tags present but images normalised to 0 URLs — check images column / shape',
        );
      }
      console.log('[generate-campaign] brand_assets for campaign pool (DB):', {
        normalizedImageCount: normalizedAssetImages.length,
        alignedTagCount: alignedAssetTags.length,
        assetPoolImageCount: assetPool.images.length,
        weeklyWorkPhotoOnly,
        rawDbImageFieldType: brandAssets?.images == null ? 'null' : typeof brandAssets.images,
      });
      const tagOrdered = selectPhotosForCampaign(
        assetPool.images,
        assetPool.legacy,
        assetPool.v2Json,
        preset.id,
        preset.title,
        {
          max: Math.max(assetPool.images.length, 1),
        },
      );
      const seen = new Set(tagOrdered);
      brandImages = [...tagOrdered, ...resolved.filter((u) => !seen.has(u))];
      urlToTagsForCampaign = buildUrlToTagsForPool(
        assetPool.images,
        assetPool.legacy,
        assetPool.v2Json,
        brandImages,
      );
      imagePool = [...new Set(brandImages)].filter((u) => {
        const tags = urlToTagsForCampaign.get(u) ?? ['hand_lifestyle', 'minimal'];
        return !isExcludedFromPhotoPool(tags);
      });
      campaignImagePickState = createCampaignImagePickState();
      console.log(
        `[generate-campaign] Themed campaign — ${brandImages.length} brand images (${tagOrdered.length} tag-ordered from assets first), imagePool: ${imagePool.length}, weeklyWorkPhotoOnly: ${weeklyWorkPhotoOnly}`,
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

    // Canonical weekly MVP flow:
    // BrandCard -> weekly preset -> content type -> code-chosen approved layout
    // -> AI copy -> toggled_fields -> React SSR render -> ai_html cache
    // -> review/edit/export.
    // Layout selection is complete before any copy request; the model never
    // chooses a template or returns HTML.
    const weeklyPostPlans = preset.creatives.map((template, index) => {
      const rawLayoutType = typeof template.layout_type === 'string' ? template.layout_type : '';
      const resolvedLayoutType = coerceLegacyCampaignLayoutTypeToToggled(rawLayoutType);
      const workspaceTheme = confirmedBrandThemeId ?? layoutFamilyToToggledThemeId(brandSettings.layout_family);
      const themedLayoutType = applyToggledThemeOverride(resolvedLayoutType, workspaceTheme);
      const fallbackLayoutType = activeBrandCard && !parseToggledLayoutType(themedLayoutType)
        ? defaultCardToggledLayoutType(activeBrandCard.preferredLayoutStyle)
        : themedLayoutType;
      const fallbackSpec = parseToggledLayoutType(fallbackLayoutType);
      const role = firstText(template.role) || `post_${index + 1}`;
      const postType = isVibeWeeklyPack
        ? avoidUnsupportedAdvicePostType({
            postType: inferWeeklyPostType({
              role,
              index,
              total: preset.creatives.length,
              memory: campaignMemory,
            }),
            role,
            memory: campaignMemory,
            groundedAdvice: qualityContext.groundedAdvice,
          })
        : firstText(template.role) || 'campaign_post';
      const layoutId = isVibeWeeklyPack
        ? chooseVibeLayoutId({
            vibe: activeVibePack,
            postType,
            fallbackLayoutId: fallbackSpec?.layout ?? null,
            index,
          })
        : fallbackSpec?.layout ?? 'hero';
      const layoutType = isVibeWeeklyPack
        ? replaceToggledLayoutId(fallbackLayoutType, layoutId, workspaceTheme)
        : fallbackLayoutType;
      return {
        index,
        role,
        postType,
        goal: buildWeeklyPostGoal(postType, campaignMemory),
        layoutId,
        layoutType,
        vibePackId: activeVibePack.id,
        rendererNotes: [
          `Use the ${activeVibePack.name} vibe pack.`,
          `Post type: ${postType}.`,
          `Layout selected from existing Toggled layouts: ${layoutId}.`,
          'Use uploaded real nail photos only; do not generate or alter nail work.',
        ].join(' '),
      };
    });

    // Optionally generate AI copy for themed campaigns (using DB ai_prompt when available)
    let aiCopyResults: AiCreativeCopy[] | null = null;
    if (isThemedPreset && promptTemplate) {
      const openaiKey = Deno.env.get('OPENAI_API_KEY');
      if (openaiKey) {
        try {
          const filledPrompt =
            renderPromptTemplate(promptTemplate, {
              brand_name: qualityContext.brandName || 'Brand',
              tone_of_voice: campaignToneOfVoice,
              audience: campaignAudience,
              offer_details: concreteOfferDetails || '',
              campaign_context: combinedCampaignContext,
              brand_summary: qualityContext.brandSummary,
              key_services: qualityContext.keyServices.join(', '),
              most_profitable_service: qualityContext.mostProfitableService,
              quiet_periods: qualityContext.quietPeriods,
              current_offer: qualityContext.currentOffer,
              owner_provided_details: qualityContext.ownerProvidedDetails,
              preferred_content_goal: qualityContext.preferredContentGoal,
              opportunity_title: qualityContext.opportunityTitle,
              why_this_fits: qualityContext.opportunityWhy,
              recommended_reason: qualityContext.opportunityWhy,
              concept_angle: qualityContext.opportunityAngle,
              visual_direction: qualityContext.opportunityVisualDirection,
              caption_direction: qualityContext.opportunityCaptionDirection,
              target_intent_key: qualityContext.presetIntent,
            }) + campaignBrandVoiceAppendix + `

Vibe-aware weekly structure:
${weeklyPostPlans.map((plan) => `${plan.index + 1}. role=${plan.role}; content_type=${plan.postType}; copy_goal=${plan.goal}`).join('\n')}

Output contract:
- Return ONLY a JSON array with ${preset.creatives.length} objects.
- Each object may contain copy fields only: title, subtitle, cta.
- Do not return layout IDs, template IDs, design instructions, renderer notes, HTML, or image prompts.
- Follow each listed content_type and copy_goal in order.
- Do not invent services, prices, reviews, dates, discounts, awards, availability, or testimonials.
- Keep the user's real nail photos as the visual hero; never ask for AI image generation or img2img.`.trimEnd();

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
            const parsed = JSON.parse(jsonText) as unknown;
            const normalizedCopy = normalizeAiCreativeCopy(parsed, preset.creatives.length);
            if (normalizedCopy) {
              aiCopyResults = normalizedCopy;
              console.log('[generate-campaign] AI copy generated successfully');
            } else {
              console.warn('[generate-campaign] AI copy response failed validation, using preset fallbacks');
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
      postType: string;
      goal: string;
      layoutId: string;
      vibePackId: string;
      rendererNotes: string;
      selectedPhotoUrls: string[];
      layout_type: string;
      header_text: string;
      description_text: string;
      cta_text: string;
      content_text: string | null;
      insertPayload: Record<string, unknown>;
    }> = [];

    for (let i = 0; i < preset.creatives.length; i++) {
      const template = preset.creatives[i];
      const plan = weeklyPostPlans[i];
      const finalLayoutType = plan.layoutType;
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
          const aiHeader = firstText(row.header);
          const aiDescription = firstText(row.description);
          if (
            aiHeader &&
            !containsGenericMarketingFiller(aiHeader)
          ) {
            headerText = aiHeader;
          }
          if (
            aiDescription &&
            !containsGenericMarketingFiller(aiDescription)
          ) {
            descriptionText = aiDescription;
          }
          if (typeof row.cta === 'string' && row.cta.trim() && !containsGenericMarketingFiller(row.cta)) {
            ctaText = row.cta.trim();
          }
        }

        // Set Instagram handle as @brandname
        const brandHandleSource = firstText(brandSettings.instagram_handle, confirmedBrandName);
        const brandHandle = brandHandleSource
          ? `@${brandHandleSource.toLowerCase().replace(/^@/, '').replace(/\s+/g, '')}`
          : '';
        contentText = brandHandle;

        // Assign brand images to the correct columns for this layout (per-creative preferred_tags + LRU)
        const creativePreferred = parseCreativePreferredTags(template as Record<string, unknown>);
        const opportunityTags = opportunityPreferredTags(qualityContext, firstText(template.role));
        const presetTags = getPreferredTagsForCampaign(preset.id, preset.title);
        const preferredTagsForCreative = mergePreferredTags(
          vibePreferredTags(activeVibePack, plan.postType),
          opportunityTags,
          creativePreferred,
          presetTags,
        );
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
        if (activeBrandCard && !backgroundImageUrl && !imageAUrl && !imageBUrl) {
          throw new Error(
            `Weekly pack creative "${template.role || i + 1}" did not receive an uploaded nail work photo.`,
          );
        }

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

      if (isVibeWeeklyPack) {
        const fallbackCopy = buildWeeklyFallbackCopy({
          postType: plan.postType,
          role: plan.role,
          header: headerText,
          description: descriptionText,
          cta: ctaText,
        }, weeklyFallbackContext, i);
        const qualityOptions = { groundedAdvice: qualityContext.groundedAdvice };
        const headerChoice = resolveWeeklyCopyText(headerText, fallbackCopy.header, qualityOptions);
        const descriptionChoice = resolveWeeklyCopyText(descriptionText, fallbackCopy.description, qualityOptions);
        const ctaChoice = resolveWeeklyCopyText(ctaText, fallbackCopy.cta, qualityOptions);
        const useRoleFallback = headerChoice.usedFallback || descriptionChoice.usedFallback || ctaChoice.usedFallback;
        headerText = useRoleFallback ? fallbackCopy.header : headerChoice.text;
        descriptionText = useRoleFallback ? fallbackCopy.description : descriptionChoice.text;
        ctaText = useRoleFallback ? fallbackCopy.cta : ctaChoice.text;
        if (useRoleFallback) {
          console.warn('[generate-campaign] Weekly on-image copy failed quality checks; applied role-specific fallback:', {
            post: i + 1,
            role: plan.role,
            postType: plan.postType,
            headerIssues: headerChoice.reasons,
            descriptionIssues: descriptionChoice.reasons,
            ctaIssues: ctaChoice.reasons,
          });
        }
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
      const creativeHeaderColor = brandSecondary;
      const creativeCTABgColor = brandPrimary;
      const creativeDescriptionColor = brandSecondary;
      const ctaBgHex =
        typeof creativeCTABgColor === 'string' && creativeCTABgColor.trim()
          ? creativeCTABgColor.trim()
          : '#101828';
      const creativeCTATextColor = ctaTextColorForBackground(ctaBgHex, null);

      const insertPayload: Record<string, unknown> = {
        campaign_id: campaign.id,
        layout_type: finalLayoutType,
        aspect_ratio: '1080x1350',
        background_image_url: backgroundImageUrl,
        background_source: activeBrandCard ? 'brand_assets' : isThemedPreset ? 'brand_dna' : 'ai_generated',
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText,
        show_header: true,
        show_description: descriptionText !== '',
        show_cta: ctaText !== '',
        show_logo: true,
        brand_logo_url: confirmedBrandLogoUrl || null,
        font_family: confirmedBrandFontFamily,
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
        role: firstText(template.role) || plan.role,
        postType: plan.postType,
        goal: plan.goal,
        layoutId: plan.layoutId,
        vibePackId: plan.vibePackId,
        rendererNotes: plan.rendererNotes,
        selectedPhotoUrls: [backgroundImageUrl, imageAUrl, imageBUrl].filter((url): url is string => typeof url === 'string' && url.trim().length > 0),
        layout_type: finalLayoutType,
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText,
        insertPayload,
      });
    }

    // -----------------------------------------------------------------
    // Per-creative Instagram captions. caption_text is canonical social copy;
    // campaign.social_copy remains a compatibility home for campaign-level
    // Instagram/Facebook copy.
    // -----------------------------------------------------------------
    const openaiKeyForCaptions = Deno.env.get('OPENAI_API_KEY') || null;
    let captionResults: string[] | null = null;

    const buildFallbackCaption = (d: (typeof creativeDrafts)[number], index: number) => {
      if (isVibeWeeklyPack) {
        return buildWeeklyFallbackCopy({
          postType: d.postType,
          role: d.role,
          header: d.header_text,
          description: d.description_text,
          cta: d.cta_text,
        }, weeklyFallbackContext, index).caption;
      }
      const intentFallback = buildFallbackCaptionForIntent(qualityContext, d);
      if (intentFallback.trim()) return intentFallback.trim();
      return (preset.description || campaign.description || '').toString().trim();
    };

    if (openaiKeyForCaptions) {
      try {
        const captionPrompt = `
You are a social media copywriter for ${qualityContext.brandName || 'this brand'}.
${voiceSample
  ? `VOICE SAMPLE — Write ALL captions in EXACTLY this style (match vocabulary, emojis, energy, sentence length):\n"${voiceSample}"\n`
  : `Tone of voice: ${campaignToneOfVoice}.\n`}Target audience: ${campaignAudience}.
Campaign quality context:
${combinedCampaignContext}${campaignExamplesSection}

Write ONE Instagram caption per creative.
- Captions must be relevant to the on-image text and the creative role.
- 1–2 short paragraphs, unless the voice sample is longer.
- Match the voice sample style exactly — do not default to generic marketing language.
- Use concrete service, offer, booking, client-proof, or seasonal details from the quality context when available.
- If user details are provided, every caption must include at least one concrete phrase from those details.
- Follow the Radar angle, visual direction, and caption direction when present.
- Include a clear booking/enquiry CTA when useful.
- Avoid generic filler phrases: "stops the scroll", "ready to make a statement", "dive into", "your best look yet", "quality you can trust".
- Make every caption meaningfully different; do not repeat or lightly paraphrase another post.
- Never mention internal planning labels such as "fill quiet slots", "content focus", "preferred content goal", "copy_goal", or "content_type".
- ${qualityContext.groundedAdvice
  ? `For prep, aftercare, longevity, removal, infill, or product advice, use only facts stated in this saved guidance: ${qualityContext.groundedAdvice}`
  : 'No saved prep/aftercare/policy guidance is available, so do not give prep, aftercare, longevity, removal, infill, or product advice.'}
- Do not invent prices, dates, discounts, availability, testimonials, client names, or awards.
- Do NOT include markdown fences.

Creatives (in order):
${creativeDrafts
  .map((d, idx) => {
    const h = (d.header_text || '').replace(/\s+/g, ' ').trim();
    const desc = (d.description_text || '').replace(/\s+/g, ' ').trim();
    const cta = (d.cta_text || '').replace(/\s+/g, ' ').trim();
    return `${idx + 1}. content_type=${d.postType}; role=${d.role}; copy_goal="${d.goal}"; title="${h}"; subtitle="${desc}"; cta="${cta}"`;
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
              .map((v) => (typeof v === 'string' ? v.trim() : ''));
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

    const fallbackCaptions = creativeDrafts.map((draft, index) => buildFallbackCaption(draft, index));
    const preliminaryCaptionChoices = creativeDrafts.map((draft, index) => chooseCreativeCaption(
      captionResults?.[index] ?? '',
      fallbackCaptions[index],
      requiredOwnerDetails,
      qualityContext,
    ));
    const resolvedWeeklyCaptions = isVibeWeeklyPack
      ? resolveDistinctWeeklyCaptions(
          preliminaryCaptionChoices.map((choice, index) => ({
            candidate: choice.text,
            fallback: fallbackCaptions[index],
          })),
          { groundedAdvice: qualityContext.groundedAdvice },
        )
      : preliminaryCaptionChoices.map((choice) => ({ text: choice.text, usedFallback: false, reasons: [] }));

    if (isVibeWeeklyPack) {
      const copyProblems = validateWeeklyPackCopy(
        creativeDrafts.map((draft, index) => ({
          header: draft.header_text,
          description: draft.description_text,
          cta: draft.cta_text,
          caption: resolvedWeeklyCaptions[index].text,
        })),
        { groundedAdvice: qualityContext.groundedAdvice },
      );
      if (copyProblems.length > 0) {
        console.error('[generate-campaign] Weekly copy quality gate blocked the pack:', copyProblems);
        throw new Error('Weekly copy quality gate failed');
      }
    }

    // Insert creatives only after the complete weekly copy set passes validation.
    const captionDebug: Array<{ post: number; source: string; hasOwnerDetail: boolean; preview: string }> = [];
    for (let i = 0; i < creativeDrafts.length; i++) {
      const draft = creativeDrafts[i];
      const captionChoice = preliminaryCaptionChoices[i];
      const resolvedCaption = resolvedWeeklyCaptions[i];
      const caption = resolvedCaption.text;
      const captionSource = resolvedCaption.usedFallback
        ? `quality_gate_fallback:${resolvedCaption.reasons.join('+')}`
        : captionChoice.source;
      captionDebug.push({
        post: i + 1,
        source: captionSource,
        hasOwnerDetail: requiredOwnerDetails.trim() ? containsSignificantDetail(caption, requiredOwnerDetails) : false,
        preview: caption.slice(0, 140),
      });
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
          confirmedBrandName || 'Brand';
        const rowForRender = {
          ...creative,
          toggled_layout_id: toggledSpec.layout,
          toggled_theme_id: toggledSpec.theme,
          instagram_handle: brandSettings.instagram_handle ?? null,
          business_name: businessName,
          ...(campaignBrandOverrides ? { brandOverrides: campaignBrandOverrides } : {}),
        };
        const aiHtml = renderToggledCreativeDbRow(rowForRender);
        const mergedFields = mergeToggledFieldsFromCreative(rowForRender);
        if (aiHtml && mergedFields) {
          const visualRecipeId = resolveVisualRecipeId(campaignBrandOverrides?.visualWorldId, toggledSpec.layout);
          let fieldsWithRecipe: Record<string, unknown> = visualRecipeId
            ? { ...(mergedFields as Record<string, unknown>), visualRecipeId }
            : (mergedFields as Record<string, unknown>);
          fieldsWithRecipe = {
            ...fieldsWithRecipe,
            generation: {
              source: 'generate-campaign',
              presetId,
              campaignPresetId: preset.id,
              vibePackId: draft.vibePackId,
              vibePackName: activeVibePack.name,
              vibePackPresetId: activeVibePack.presetId,
              postType: draft.postType,
              role: draft.role,
              goal: draft.goal,
              selectedLayoutId: draft.layoutId,
              layoutType: draft.layout_type,
              toggledLayoutId: toggledSpec.layout,
              toggledThemeId: toggledSpec.theme,
              selectedPhotoUrl: draft.selectedPhotoUrls[0] ?? null,
              selectedPhotoUrls: draft.selectedPhotoUrls,
              captionText: caption,
              editableFields: ['title', 'subtitle', 'cta', 'image', 'caption'],
              rendererNotes: draft.rendererNotes,
              realPhotoPolicy: 'uploaded_work_photos_only_no_ai_image_generation',
            },
            vibePackId: draft.vibePackId,
            postType: draft.postType,
          };
          if (BRAND_LAYOUT_LIBRARY_GENERATION_ENABLED) {
            try {
              const selection = selectBrandLayoutForCreative(brandLayoutLibrary, {
                creativeRole: draft.role,
                presetIntent: qualityContext.presetIntent,
                presetTitle: preset.title,
                layoutType: draft.layout_type,
                hasImages: Boolean(creative.background_image_url || creative.image_a_url || creative.image_b_url),
              }, {
                requireExactRoleMatch: true,
              });
              if (selection) {
                fieldsWithRecipe = withBrandLayoutLibraryFields(fieldsWithRecipe, selection);
                console.log('[generate-campaign] Brand Layout Library layout selected:', {
                  creative_id: creative.id,
                  creative_role: draft.role,
                  requested_role: selection.requestedRole,
                  selected_entry_id: selection.entry.id,
                  selected_entry_role: selection.entry.role,
                  match_type: selection.matchType,
                });
              } else {
                console.log('[generate-campaign] Brand Layout Library no exact role match; using existing template fields:', {
                  creative_id: creative.id,
                  creative_role: draft.role,
                });
              }
            } catch (layoutLibraryError: unknown) {
              const msg = layoutLibraryError instanceof Error ? layoutLibraryError.message : 'Unknown layout library error';
              console.warn('[generate-campaign] Brand Layout Library selection failed; using existing template fields:', msg);
            }
          }
          const aiHtmlWithFields = renderToggledCreativeDbRow({
            ...rowForRender,
            toggled_fields: fieldsWithRecipe,
          }) ?? aiHtml;
          // toggled_fields is the canonical render payload. ai_html is only a
          // derived SSR cache and may be discarded/regenerated at any time.
          const { error: toggledUpError } = await supabase
            .from('creatives')
            .update({
              ai_html: aiHtmlWithFields,
              toggled_layout_id: toggledSpec.layout,
              toggled_theme_id: toggledSpec.theme,
              toggled_fields: fieldsWithRecipe,
            })
            .eq('id', creative.id);
          if (toggledUpError) {
            console.warn('[generate-campaign] canonical Toggled fields/cache update failed:', toggledUpError.message);
          } else {
            Object.assign(creative, {
              ai_html: aiHtmlWithFields,
              toggled_layout_id: toggledSpec.layout,
              toggled_theme_id: toggledSpec.theme,
              toggled_fields: fieldsWithRecipe,
            });
          }
        }
      }
    }

    console.log('[generate-campaign] All creatives created successfully');
    console.log('[generate-campaign] Response creatives:', creatives.map(c => ({ id: c.id, layout_type: c.layout_type })));
    console.log('[generate-campaign] Vibe weekly plans:', weeklyPostPlans.map((plan) => ({
      post: plan.index + 1,
      vibePackId: plan.vibePackId,
      postType: plan.postType,
      layoutId: plan.layoutId,
      goal: plan.goal,
    })));
    console.log('[generate-campaign] Caption QA summary:', {
      presetId,
      vibePackId: activeVibePack.id,
      offerDetails,
      campaignContext,
      ownerProvidedDetails: requiredOwnerDetails,
      captions: captionDebug,
    });

    return new Response(
      JSON.stringify({
        success: true,
        campaign: campaign,
        creatives: creatives,
        creative_direction: effectiveCreativeDirection,
        debug_summary: {
          preset_id: presetId,
          received_offer_details: offerDetails,
          received_campaign_context: campaignContext,
          owner_provided_details: requiredOwnerDetails,
          vibe_pack_id: activeVibePack.id,
          vibe_pack_name: activeVibePack.name,
          weekly_post_plans: weeklyPostPlans,
          caption_sources: captionDebug,
        },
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
      'Campaign opportunity not found for workspace',
      'Brand identity setup is not ready yet. Apply the brand_card migration before generating weekly packs.',
      'Confirm your Brand Identity in Brand DNA before generating a weekly pack.',
      'Confirm your updated Brand Identity in Brand DNA before generating a weekly pack.',
      'Your saved Brand Identity is invalid. Reconfirm it in Brand DNA before generating a weekly pack.',
      'Add at least one nail work photo before generating a weekly pack.',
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
