/**
 * Resolve effective per-image tag arrays from legacy image_tags + image_tags_v2 JSONB.
 */

import { PLACEHOLDER_BRAND_IMAGES } from './placeholder-images.ts';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

/** Pad legacy text tags to match image column length (default matches legacy classifier fallback). */
export function alignLegacyImageTagsToCount(tags: unknown, imageCount: number): string[] {
  const arr = Array.isArray(tags)
    ? tags
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0)
    : [];
  const out: string[] = [];
  for (let i = 0; i < imageCount; i++) {
    out.push(arr[i] ?? 'lifestyle');
  }
  return out;
}

/** Pad tag arrays and merge royalty-free placeholders when fewer than 2 photos. */
export function augmentBrandAssetsWithPlaceholders(
  normalizedImages: string[],
  alignedLegacy: string[],
  imageTagsV2Raw: Json | null | undefined,
): { images: string[]; legacy: string[]; v2Json: Json } {
  const images = [...normalizedImages];
  const legacy = [...alignedLegacy];
  const parsed = parseImageTagsV2(imageTagsV2Raw ?? null);
  const v2Rows: string[][] = [];
  for (let i = 0; i < images.length; i++) {
    const row = parsed?.[i];
    v2Rows.push(row?.length ? [...row] : effectiveTagsForImageIndex(i, legacy, imageTagsV2Raw ?? null));
  }
  if (images.length >= 2) {
    return { images, legacy, v2Json: v2Rows as unknown as Json };
  }
  for (const ph of PLACEHOLDER_BRAND_IMAGES) {
    images.push(ph.url);
    legacy.push(ph.tags[0] ?? 'hand_lifestyle');
    v2Rows.push([...ph.tags]);
  }
  return { images, legacy, v2Json: v2Rows as unknown as Json };
}

const DEFAULT_EFFECTIVE: string[] = ['hand_lifestyle', 'minimal'];

/** Legacy Vision tags → expanded v2-style tokens for matching. */
export function expandLegacyTagToTags(raw: string): string[] {
  const t = raw.trim().toLowerCase();
  switch (t) {
    case 'nail_set':
      return ['nail_set', 'minimal'];
    case 'nail_set_pastel':
      return ['nail_set', 'soft'];
    case 'nail_set_dark':
      return ['nail_set', 'dark'];
    case 'nail_set_bold':
      return ['nail_art', 'bold'];
    case 'salon_interior':
      return ['salon_interior', 'minimal'];
    case 'lifestyle':
      return ['hand_lifestyle', 'soft'];
    case 'style_reference':
      return ['style_reference'];
    case 'good_example':
      return ['good_example', 'style_reference'];
    case 'product':
      return ['product', 'minimal'];
    case 'logo':
      return ['logo'];
    case 'logo_or_ad':
      return ['logo_or_ad'];
    default:
      return [...DEFAULT_EFFECTIVE];
  }
}

export function parseImageTagsV2(raw: Json | null | undefined): string[][] | null {
  if (raw == null) return null;
  if (!Array.isArray(raw)) return null;
  const out: string[][] = [];
  for (const item of raw) {
    if (!Array.isArray(item)) return null;
    const inner = item
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.trim().toLowerCase())
      .filter((x) => x.length > 0);
    out.push(inner);
  }
  return out;
}

export function effectiveTagsForImageIndex(
  index: number,
  imageTagsLegacy: string[] | null | undefined,
  imageTagsV2Raw: Json | null | undefined,
): string[] {
  const v2 = parseImageTagsV2(imageTagsV2Raw);
  if (v2 && index >= 0 && index < v2.length && v2[index]!.length > 0) {
    return [...v2[index]!];
  }
  const legacy = Array.isArray(imageTagsLegacy) ? imageTagsLegacy : [];
  const token = legacy[index];
  if (typeof token === 'string' && token.trim()) {
    return expandLegacyTagToTags(token);
  }
  return [...DEFAULT_EFFECTIVE];
}

/** Map DB creative.preferred_tags strings (old + new) to expanded tokens for ANY matching. */
export function normalizeCreativePreferredTag(raw: string): string[] {
  const t = raw.trim().toLowerCase();
  if (!t) return [];
  if (
    t === 'nail_set' ||
    t === 'nail_art' ||
    t === 'nail_closeup' ||
    t === 'hand_lifestyle' ||
    t === 'salon_interior' ||
    t === 'portrait' ||
    t === 'behind_the_scenes' ||
    t === 'product' ||
    t === 'minimal' ||
    t === 'bold' ||
    t === 'soft' ||
    t === 'dark'
  ) {
    return [t];
  }
  return expandLegacyTagToTags(t).filter((x, i, a) => a.indexOf(x) === i);
}
