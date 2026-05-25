import type { LayoutFamily, LayoutTemplate, PostConfig } from './types.ts';

function normalizeKeywordToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function parseVibeKeywords(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .flatMap((v) => (typeof v === 'string' ? [v] : []))
      .flatMap((v) => v.split(/[,\n|/]+/g))
      .map((v) => normalizeKeywordToken(v))
      .flatMap((v) => v.split(/\s+/g))
      .map((t) => t.trim())
      .filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/[,\n|/]+/g)
      .map((v) => normalizeKeywordToken(v))
      .flatMap((v) => v.split(/\s+/g))
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

export function selectFamilyFromVibe(vibeKeywords: string[]): LayoutFamily {
  const kw = vibeKeywords.map((k) => k.toLowerCase());

  const editorialKeywords = [
    'editorial',
    'minimal',
    'clean',
    'light',
    'airy',
    'luxury',
    'soft',
    'neutral',
    'muted',
    'elegant',
    'fine',
    'quiet',
    'understated',
  ];
  const coolGirlKeywords = [
    'cool',
    'indie',
    'expressive',
    'fun',
    'feminine',
    'playful',
    'trendy',
    'aesthetic',
    'moody',
    'pink',
    'mauve',
    'burgundy',
    'girly',
    'soft-glam',
    'vintage',
  ];
  const boldPromoKeywords = [
    'bold',
    'promo',
    'offer',
    'direct',
    'strong',
    'vibrant',
    'energetic',
    'promotional',
    'loud',
    'confident',
    'urban',
    'graphic',
  ];

  const score = (keywords: string[]) =>
    kw.filter((k) => keywords.some((kw2) => k.includes(kw2))).length;

  const scores: Record<LayoutFamily, number> = {
    'editorial-minimal': score(editorialKeywords),
    'cool-girl': score(coolGirlKeywords),
    'bold-promo': score(boldPromoKeywords),
  };

  const top = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]!;
  return (top[1]! > 0 ? top[0]! : 'bold-promo') as LayoutFamily;
}

/**
 * Maps Brand DNA `brand_settings.brand_vibe` slug → Controlled V1 family (see Brand DNA presets).
 * When set, wins over keyword scoring — avoids e.g. `soft_feminine` splitting into `soft` + `feminine`
 * and tying editorial vs cool-girl (keyword tie-break wrongly favoured editorial).
 */
export function layoutFamilyFromBrandVibeSlug(slug: string | null | undefined): LayoutFamily | null {
  const s = typeof slug === 'string' ? slug.trim().toLowerCase() : '';
  if (!s) return null;
  if (s === 'clean_minimal') return 'editorial-minimal';
  if (s === 'bold_striking') return 'bold-promo';
  if (s === 'soft_feminine') return 'cool-girl';
  return null;
}

function resolveLayoutFamily(options: {
  vibeKeywords: string[];
  brandVibeSlug?: string | null;
}): LayoutFamily {
  const fromSlug = layoutFamilyFromBrandVibeSlug(options.brandVibeSlug);
  if (fromSlug) return fromSlug;
  return selectFamilyFromVibe(options.vibeKeywords);
}

const TEMPLATE_CYCLE: LayoutTemplate[] = ['float', 'bottom-strip', 'announcement', 'duo'];

export function selectTemplate(options: {
  family: LayoutFamily;
  campaignPresetId?: string | null;
  postNumber?: number | null;
}): LayoutTemplate {
  const preset = typeof options.campaignPresetId === 'string' ? options.campaignPresetId.trim() : '';
  if (preset === 'slow_week_filler') {
    return 'bottom-strip';
  }
  const n = options.postNumber;
  if (typeof n === 'number' && Number.isFinite(n)) {
    return TEMPLATE_CYCLE[(Math.max(1, n) - 1) % 4]!;
  }
  return 'float';
}

const LAYOUT_FAMILIES: LayoutFamily[] = ['editorial-minimal', 'bold-promo', 'cool-girl'];
const LAYOUT_TEMPLATES: LayoutTemplate[] = ['float', 'bottom-strip', 'announcement', 'duo'];

function isLayoutFamily(value: string): value is LayoutFamily {
  return (LAYOUT_FAMILIES as readonly string[]).includes(value);
}

function isLayoutTemplate(value: string): value is LayoutTemplate {
  return (LAYOUT_TEMPLATES as readonly string[]).includes(value);
}

/**
 * Explicit layout from the client overrides vibe-based family/template;
 * otherwise uses brand vibe slug (when present) + keyword fallback + selectTemplate.
 */
export function resolveControlledLayout(options: {
  vibeKeywords: string[];
  campaignPresetId: string;
  layoutFamily?: string | null;
  layoutTemplate?: string | null;
  postNumber?: number | null;
  /** `brand_settings.brand_vibe` slug — drives family when layout_family not set. */
  brandVibeSlug?: string | null;
}): { family: LayoutFamily; template: LayoutTemplate } {
  const preset = options.campaignPresetId;
  const rawF = typeof options.layoutFamily === 'string' ? options.layoutFamily.trim() : '';
  const rawT = typeof options.layoutTemplate === 'string' ? options.layoutTemplate.trim() : '';
  const postNumber = options.postNumber;

  const fam = rawF && isLayoutFamily(rawF) ? rawF : null;
  const tpl = rawT && isLayoutTemplate(rawT) ? rawT : null;

  if (fam && tpl) {
    return { family: fam, template: tpl };
  }

  if (tpl) {
    const family = resolveLayoutFamily({
      vibeKeywords: options.vibeKeywords,
      brandVibeSlug: options.brandVibeSlug,
    });
    return { family, template: tpl };
  }

  if (fam) {
    return {
      family: fam,
      template: selectTemplate({ family: fam, campaignPresetId: preset, postNumber }),
    };
  }

  const family = resolveLayoutFamily({
    vibeKeywords: options.vibeKeywords,
    brandVibeSlug: options.brandVibeSlug,
  });
  return {
    family,
    template: selectTemplate({ family, campaignPresetId: preset, postNumber }),
  };
}

export function buildPostConfig(options: {
  family: LayoutFamily;
  template: LayoutTemplate;
  headline: string;
  supportingCopy: string;
  offer: string;
  cta: string;
}): PostConfig {
  const { family, template } = options;
  /** Short optional label only; do not fall back to supporting copy (avoids duplicate body text in pill + subheading). */
  const offer = typeof options.offer === 'string' ? options.offer.trim() : '';

  if (family === 'editorial-minimal') {
    return {
      family,
      template,
      headline: options.headline,
      supportingCopy: options.supportingCopy,
      offer,
      cta: options.cta,
      alignment: 'split',
      emphasisStyle: 'none',
      offerStyle: 'inline',
    };
  }
  if (family === 'cool-girl') {
    return {
      family,
      template,
      headline: options.headline,
      supportingCopy: options.supportingCopy,
      offer,
      cta: options.cta,
      alignment: 'left-heavy',
      emphasisStyle: 'block',
      offerStyle: 'badge',
    };
  }
  return {
    family,
    template,
    headline: options.headline,
    supportingCopy: options.supportingCopy,
    offer,
    cta: options.cta,
    alignment: 'center',
    emphasisStyle: 'none',
    offerStyle: 'slab',
  };
}
