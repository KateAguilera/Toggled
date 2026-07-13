export function normalizeBrandAssetTags(tags: string[]): string[] {
  return tags.map((tag) => tag.toLowerCase().trim()).filter(Boolean);
}

const NON_HERO_TAGS = new Set([
  "behind_the_scenes",
  "context_only",
  "logo",
  "logo_or_ad",
  "other_business",
  "portrait",
  "product",
  "product_shelf",
  "reception",
  "salon_interior",
  "staff",
  "team",
  "team_photo",
]);

export function isExcludedFromPhotoPoolTags(tags: string[]): boolean {
  return normalizeBrandAssetTags(tags).some((tag) =>
    tag === "logo" ||
    tag === "logo_or_ad" ||
    tag === "style_reference" ||
    tag === "good_example" ||
    NON_HERO_TAGS.has(tag)
  );
}

export function isUsableWorkPhotoTags(tags: string[]): boolean {
  const normalized = normalizeBrandAssetTags(tags);
  const isReference = normalized.includes("style_reference") || normalized.includes("good_example");
  const isLogo = normalized.includes("logo") || normalized.includes("logo_or_ad");
  const isBusinessContext = normalized.some((tag) => NON_HERO_TAGS.has(tag));
  const isWorkLike = normalized.some((tag) =>
    tag.includes("nail") ||
    tag === "recent_work" ||
    tag === "work_photo" ||
    tag === "hand_lifestyle"
  );
  return isWorkLike && !isReference && !isLogo && !isBusinessContext;
}

export function normalizeUploadedWorkPhotoTagsForHeroPool(rawTags: string[]): string[] {
  const normalized = Array.from(new Set(normalizeBrandAssetTags(rawTags)));
  const tags = normalized.length > 0 ? normalized : ["context_only", "other_business"];
  if (isUsableWorkPhotoTags(tags)) {
    return Array.from(new Set([...tags, "recent_work", "work_photo"]));
  }
  if (tags.some((tag) => tag === "style_reference" || tag === "good_example" || tag === "logo" || tag === "logo_or_ad")) {
    return tags;
  }
  return Array.from(new Set([...tags, "other_business", "context_only"]));
}

function fallbackCanonicalUrl(raw: string): string {
  const trimmed = raw.trim();
  const queryIndex = trimmed.search(/[?#]/);
  return queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex);
}

export function canonicalBrandAssetKey(raw: unknown): string {
  if (typeof raw !== "string" || raw.trim().length === 0) return "";
  const trimmed = raw.trim();
  try {
    const url = new URL(trimmed);
    const path = decodeURIComponent(url.pathname).replace(/\/+/g, "/");
    const storageMatch = path.match(/\/storage\/v1\/(?:object|render\/image)\/(?:public|sign|authenticated)\/brand-assets\/(.+)$/);
    if (storageMatch?.[1]) return `brand-assets/${storageMatch[1].replace(/^\/+/, "")}`;
    const bucketMatch = path.match(/\/brand-assets\/(.+)$/);
    if (bucketMatch?.[1]) return `brand-assets/${bucketMatch[1].replace(/^\/+/, "")}`;
    return `${url.origin}${path}`;
  } catch {
    return fallbackCanonicalUrl(trimmed);
  }
}

export function canonicalBrandAssetKeys(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map(canonicalBrandAssetKey)
        .filter((key) => key.length > 0),
    ),
  ).sort();
}

export function stringSetsMatch(leftRaw: unknown, rightRaw: unknown): boolean {
  const left = Array.isArray(leftRaw)
    ? Array.from(new Set(leftRaw.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()))).sort()
    : [];
  const right = Array.isArray(rightRaw)
    ? Array.from(new Set(rightRaw.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()))).sort()
    : [];
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
