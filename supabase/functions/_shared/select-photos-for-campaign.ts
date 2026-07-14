/**
 * Order brand asset photos by campaign vs image tags (multi-tag aware).
 * Shared by generate-creative-ai and generate-campaign template image assignment.
 * Default max=3 for AI HTML; pass a large max for full template round-robin.
 */

import type { Json } from './image-tag-resolution.ts';
import { effectiveTagsForImageIndex } from './image-tag-resolution.ts';
import {
  isExcludedFromPhotoPoolTags,
  isUsableWorkPhotoTags as isUsableWorkPhotoTagSet,
} from './brand-asset-rules.ts';

/** Preferred tag order by campaign_definitions.id */
export const CAMPAIGN_ID_PREFERRED_TAGS: Record<string, string[]> = {
  summer_glow: ['hand_lifestyle', 'soft', 'nail_set'],
  wedding_season: ['nail_set', 'soft', 'portrait'],
  nail_art_showcase: ['nail_art', 'bold', 'nail_closeup'],
  new_service_launch: ['nail_art', 'salon_interior', 'nail_set'],
  back_to_school: ['nail_set', 'minimal', 'hand_lifestyle'],
  autumn_transition: ['nail_art', 'dark', 'nail_set'],
  halloween: ['nail_art', 'dark', 'bold'],
  black_friday: ['nail_set', 'soft', 'portrait'],
  christmas_glam: ['nail_art', 'bold', 'nail_set'],
  christmas_gift_voucher_push: ['salon_interior', 'soft', 'nail_set'],
  new_year_reset: ['nail_set', 'minimal', 'hand_lifestyle'],
  business_essentials: ['nail_set', 'salon_interior', 'hand_lifestyle'],
  new_client_welcome: ['portrait', 'salon_interior', 'nail_set'],
  slow_week_filler: ['nail_art', 'bold', 'nail_set'],
  payday_booking_push: ['nail_set', 'hand_lifestyle', 'soft'],
  price_increase_announcement: ['salon_interior', 'minimal', 'soft'],
  client_results_to_bookings: ['nail_art', 'nail_closeup', 'nail_set'],
  pre_holiday_appointments: ['hand_lifestyle', 'soft', 'nail_set'],
  autumn_colour_refresh: ['nail_art', 'dark', 'nail_set'],
  spring_refresh: ['soft', 'nail_set', 'hand_lifestyle'],
  portfolio_showcase: ['nail_art', 'nail_closeup', 'bold'],
  referral_word_of_mouth: ['portrait', 'hand_lifestyle', 'nail_set'],
  festival_nights: ['nail_art', 'dark', 'bold'],
  graduation_prom: ['nail_art', 'bold', 'portrait'],
  christmas_festive: ['nail_art', 'bold', 'nail_set'],
};

/** Title keyword fallback when campaign id is unknown or unmapped */
export const CAMPAIGN_TAG_PREFERENCES: { keywords: string[]; tags: string[] }[] = [
  { keywords: ['easter', 'spring', 'pastel', 'floral'], tags: ['soft', 'nail_set', 'hand_lifestyle'] },
  { keywords: ['summer', 'bright', 'bold'], tags: ['bold', 'nail_art', 'hand_lifestyle'] },
  { keywords: ['christmas', 'winter', 'dark', 'festive'], tags: ['dark', 'nail_set', 'nail_art'] },
  { keywords: ['salon', 'interior', 'studio', 'space'], tags: ['salon_interior', 'minimal', 'nail_set'] },
  { keywords: ['new client', 'welcome', 'first', 'intro'], tags: ['portrait', 'salon_interior', 'nail_set'] },
  { keywords: ['birthday', 'milestone', 'celebration', 'anniversary'], tags: ['bold', 'nail_art', 'portrait'] },
];

export const DEFAULT_TAG_PREFERENCE = ['nail_set', 'hand_lifestyle', 'soft'];

export function getPreferredTagsForCampaign(
  campaignId: string | undefined,
  campaignTitle: string,
): string[] {
  if (campaignId && CAMPAIGN_ID_PREFERRED_TAGS[campaignId]) {
    return [...CAMPAIGN_ID_PREFERRED_TAGS[campaignId]];
  }
  const nameLower = campaignTitle.toLowerCase();
  for (const { keywords, tags } of CAMPAIGN_TAG_PREFERENCES) {
    if (keywords.some((kw) => nameLower.includes(kw))) return [...tags];
  }
  return [...DEFAULT_TAG_PREFERENCE];
}

function normalizePreferredTags(tags: string[]): string[] {
  return tags.map((t) => t.toLowerCase().trim()).filter(Boolean);
}

function tagsForUrl(url: string, urlToTags: Map<string, string[]>): string[] {
  return urlToTags.get(url) ?? ['hand_lifestyle', 'minimal'];
}

/** True if an image is a reference/brand asset rather than content for posts. */
export function isExcludedFromPhotoPool(tags: string[]): boolean {
  return isExcludedFromPhotoPoolTags(tags);
}

export function isUsableWorkPhotoTags(tags: string[]): boolean {
  return isUsableWorkPhotoTagSet(tags);
}

export function filterUsableWorkPhotoAssets(
  images: string[],
  imageTags: string[] | null | undefined,
  imageTagsV2: Json | null | undefined,
): { images: string[]; legacy: string[]; v2Json: Json } {
  const filteredImages: string[] = [];
  const filteredLegacy: string[] = [];
  const filteredV2Rows: string[][] = [];

  for (let i = 0; i < images.length; i++) {
    const url = images[i];
    if (typeof url !== 'string' || !url.trim()) continue;
    const tags = effectiveTagsForImageIndex(i, imageTags ?? undefined, imageTagsV2 ?? undefined);
    const legacyTag = Array.isArray(imageTags) && typeof imageTags[i] === 'string'
      ? imageTags[i]!.trim().toLowerCase()
      : tags[0] ?? 'nail_set';
    const effectiveTags = [legacyTag, ...tags].map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    if (!isUsableWorkPhotoTags(effectiveTags)) continue;
    filteredImages.push(url.trim());
    filteredLegacy.push(legacyTag || tags[0] || 'nail_set');
    filteredV2Rows.push(tags);
  }

  return { images: filteredImages, legacy: filteredLegacy, v2Json: filteredV2Rows as unknown as Json };
}

function imageMatchesPreferred(urlTags: string[], preferred: string): boolean {
  const p = preferred.toLowerCase().trim();
  return urlTags.some((t) => t === p);
}

/**
 * Full pool ordering: for each preferred tag (in order), append matching URLs (stable),
 * then append remaining non-excluded URLs. Skips logos and style/reference examples entirely.
 */
export function orderPoolByTagPreference(
  pool: string[],
  urlToTags: Map<string, string[]>,
  preferredTags: string[],
): string[] {
  const tagsNorm = normalizePreferredTags(preferredTags);
  const ordered: string[] = [];
  const used = new Set<string>();

  for (const pref of tagsNorm) {
    for (const url of pool) {
      if (used.has(url)) continue;
      const ut = tagsForUrl(url, urlToTags);
      if (isExcludedFromPhotoPool(ut)) continue;
      if (imageMatchesPreferred(ut, pref)) {
        ordered.push(url);
        used.add(url);
      }
    }
  }

  for (const url of pool) {
    if (used.has(url)) continue;
    const ut = tagsForUrl(url, urlToTags);
    if (isExcludedFromPhotoPool(ut)) continue;
    ordered.push(url);
    used.add(url);
  }

  return ordered;
}

export type CampaignImagePickState = {
  /** Monotonically increasing step; higher = more recently assigned */
  step: number;
  lastUsedStep: Map<string, number>;
  usedInCampaign: Set<string>;
};

export function createCampaignImagePickState(): CampaignImagePickState {
  return { step: 0, lastUsedStep: new Map(), usedInCampaign: new Set() };
}

function commitPick(url: string, state: CampaignImagePickState): string {
  state.step += 1;
  state.lastUsedStep.set(url, state.step);
  state.usedInCampaign.add(url);
  return url;
}

function pickLruAmong(
  candidates: string[],
  ordered: string[],
  state: CampaignImagePickState,
): string {
  let best = candidates[0]!;
  let bestStep = state.lastUsedStep.get(best) ?? 0;
  let bestIdx = ordered.indexOf(best);
  for (let i = 1; i < candidates.length; i++) {
    const u = candidates[i]!;
    const s = state.lastUsedStep.get(u) ?? 0;
    const idx = ordered.indexOf(u);
    if (s < bestStep || (s === bestStep && idx < bestIdx)) {
      best = u;
      bestStep = s;
      bestIdx = idx;
    }
  }
  return best;
}

/**
 * Pick one URL for this slot. Prefers: (1) unused-in-campaign and not excluded,
 * (2) not excluded (LRU among those), (3) LRU among all eligible including excluded.
 */
export function pickImageForSlot(
  pool: string[],
  urlToTags: Map<string, string[]>,
  preferredTags: string[],
  state: CampaignImagePickState,
  excludeForThisCreative: Set<string>,
): string | null {
  if (pool.length === 0) return null;

  const ordered = orderPoolByTagPreference(pool, urlToTags, preferredTags);
  const eligible = ordered.filter((u) => isUsableWorkPhotoTags(tagsForUrl(u, urlToTags)));
  const base = eligible.length > 0
    ? eligible
    : [...new Set(pool)].filter((u) => isUsableWorkPhotoTags(tagsForUrl(u, urlToTags)));
  if (base.length === 0) return null;

  const unusedNotExcluded = base.filter(
    (u) => !excludeForThisCreative.has(u) && !state.usedInCampaign.has(u),
  );
  if (unusedNotExcluded.length > 0) {
    return commitPick(pickLruAmong(unusedNotExcluded, ordered, state), state);
  }

  const notExcluded = base.filter((u) => !excludeForThisCreative.has(u));
  if (notExcluded.length > 0) return commitPick(pickLruAmong(notExcluded, ordered, state), state);

  return commitPick(pickLruAmong(base, ordered, state), state);
}

export function selectPhotosForCampaign(
  images: string[],
  imageTags: string[] | null | undefined,
  imageTagsV2: Json | null | undefined,
  campaignId: string | undefined,
  campaignTitle: string,
  options?: { max?: number },
): string[] {
  const limit = options?.max ?? 3;
  const pairs: { url: string; tags: string[] }[] = [];
  for (let i = 0; i < images.length; i++) {
    const url = images[i];
    if (typeof url !== 'string' || !url.trim()) continue;
    const tags = effectiveTagsForImageIndex(i, imageTags ?? undefined, imageTagsV2 ?? undefined);
    if (!isUsableWorkPhotoTags(tags)) continue;
    pairs.push({ url: url.trim(), tags });
  }

  if (pairs.length === 0) return [];

  const preferredTags = getPreferredTagsForCampaign(campaignId, campaignTitle);
  const pool = pairs.map((p) => p.url);
  const urlToTags = new Map(pairs.map((p) => [p.url, p.tags] as const));
  const ordered = orderPoolByTagPreference(pool, urlToTags, preferredTags);
  return ordered.slice(0, limit);
}
