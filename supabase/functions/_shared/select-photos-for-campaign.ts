/**
 * Order brand asset photos by campaign name keywords vs image_tags (shared by
 * generate-creative-ai and generate-campaign template image assignment).
 * Default max=3 for AI HTML; pass a large max for full template round-robin.
 */

export const CAMPAIGN_TAG_PREFERENCES: { keywords: string[]; tags: string[] }[] = [
  { keywords: ['easter', 'spring', 'pastel', 'floral'], tags: ['nail_set_pastel', 'lifestyle', 'nail_set'] },
  { keywords: ['summer', 'bright', 'bold'], tags: ['nail_set_bold', 'lifestyle', 'nail_set'] },
  { keywords: ['christmas', 'winter', 'dark', 'festive'], tags: ['nail_set_dark', 'lifestyle', 'nail_set'] },
  { keywords: ['salon', 'interior', 'studio', 'space'], tags: ['salon_interior', 'lifestyle'] },
  { keywords: ['new client', 'welcome', 'first', 'intro'], tags: ['lifestyle', 'nail_set_pastel', 'nail_set'] },
  { keywords: ['birthday', 'milestone', 'celebration', 'anniversary'], tags: ['nail_set_bold', 'lifestyle', 'nail_set'] },
];

export const DEFAULT_TAG_PREFERENCE = ['nail_set', 'lifestyle', 'nail_set_pastel'];

export function getPreferredTagsForCampaignName(campaignName: string): string[] {
  const nameLower = campaignName.toLowerCase();
  for (const { keywords, tags } of CAMPAIGN_TAG_PREFERENCES) {
    if (keywords.some((kw) => nameLower.includes(kw))) return [...tags];
  }
  return [...DEFAULT_TAG_PREFERENCE];
}

function normalizePreferredTags(tags: string[]): string[] {
  return tags.map((t) => t.toLowerCase().trim()).filter(Boolean);
}

function tagForUrl(url: string, urlToTag: Map<string, string>): string {
  return (urlToTag.get(url) ?? 'lifestyle').toLowerCase();
}

/**
 * Full pool ordering: for each preferred tag (in order), append matching URLs (stable),
 * then append remaining non–logo_or_ad URLs. Skips logo_or_ad entirely.
 */
export function orderPoolByTagPreference(
  pool: string[],
  urlToTag: Map<string, string>,
  preferredTags: string[],
): string[] {
  const tagsNorm = normalizePreferredTags(preferredTags);
  const ordered: string[] = [];
  const used = new Set<string>();

  for (const tag of tagsNorm) {
    for (const url of pool) {
      if (used.has(url)) continue;
      if (tagForUrl(url, urlToTag) === 'logo_or_ad') continue;
      if (tagForUrl(url, urlToTag) === tag) {
        ordered.push(url);
        used.add(url);
      }
    }
  }

  for (const url of pool) {
    if (used.has(url)) continue;
    if (tagForUrl(url, urlToTag) === 'logo_or_ad') continue;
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
  urlToTag: Map<string, string>,
  preferredTags: string[],
  state: CampaignImagePickState,
  excludeForThisCreative: Set<string>,
): string | null {
  if (pool.length === 0) return null;

  const ordered = orderPoolByTagPreference(pool, urlToTag, preferredTags);
  const eligible = ordered.filter((u) => tagForUrl(u, urlToTag) !== 'logo_or_ad');
  const base = eligible.length > 0 ? eligible : [...new Set(pool)].filter((u) => tagForUrl(u, urlToTag) !== 'logo_or_ad');
  if (base.length === 0) return null;

  const unusedNotExcluded = base.filter(
    (u) => !excludeForThisCreative.has(u) && !state.usedInCampaign.has(u),
  );
  if (unusedNotExcluded.length > 0) return commitPick(unusedNotExcluded[0]!, state);

  const notExcluded = base.filter((u) => !excludeForThisCreative.has(u));
  if (notExcluded.length > 0) return commitPick(pickLruAmong(notExcluded, ordered, state), state);

  return commitPick(pickLruAmong(base, ordered, state), state);
}

export function selectPhotosForCampaign(
  images: string[],
  imageTags: string[] | null | undefined,
  campaignName: string,
  options?: { max?: number },
): string[] {
  const limit = options?.max ?? 3;
  const pairs: { url: string; tag: string }[] = images.map((url, i) => {
    const tags = Array.isArray(imageTags) ? imageTags : [];
    const tag = (tags[i] ?? 'lifestyle').toLowerCase();
    return { url, tag };
  }).filter((p) => p.tag !== 'logo_or_ad');

  if (pairs.length === 0) return [];

  const preferredTags = getPreferredTagsForCampaignName(campaignName);
  const pool = pairs.map((p) => p.url);
  const urlToTag = new Map(pairs.map((p) => [p.url, p.tag] as const));
  const ordered = orderPoolByTagPreference(pool, urlToTag, preferredTags);
  return ordered.slice(0, limit);
}
