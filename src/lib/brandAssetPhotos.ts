type BrandAssetPhotoParams = {
  images: unknown;
  imageTags: unknown;
  imageTagsV2: unknown;
};

function parseTagRows(raw: unknown): string[][] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) =>
    Array.isArray(item)
      ? item.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.toLowerCase())
      : [],
  );
}

export function normalizeBrandAssetImages(raw: unknown): string[] {
  return Array.isArray(raw)
    ? raw.filter((url): url is string => typeof url === "string" && url.trim().length > 0)
    : [];
}

export function tagsForBrandAssetImage(params: BrandAssetPhotoParams, index: number): string[] {
  const legacyTags = Array.isArray(params.imageTags)
    ? params.imageTags.map((tag) => (typeof tag === "string" ? tag.toLowerCase() : ""))
    : [];
  const tagsV2 = parseTagRows(params.imageTagsV2);
  return [legacyTags[index] || "lifestyle", ...(tagsV2[index] ?? [])]
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

export function isUsableWorkPhotoTags(tags: string[]): boolean {
  return isUsableWorkPhotoTagSet(tags);
}

export function countUsableWorkPhotos(params: BrandAssetPhotoParams): number {
  const images = normalizeBrandAssetImages(params.images);
  return images.filter((_url, index) => isUsableWorkPhotoTags(tagsForBrandAssetImage(params, index))).length;
}

export function listUsableWorkPhotos(params: BrandAssetPhotoParams): string[] {
  const images = normalizeBrandAssetImages(params.images);
  return images.filter((_url, index) => isUsableWorkPhotoTags(tagsForBrandAssetImage(params, index)));
}

export function pickUsableWorkPhoto(params: BrandAssetPhotoParams): string {
  const images = normalizeBrandAssetImages(params.images);
  return images.find((_url, index) => isUsableWorkPhotoTags(tagsForBrandAssetImage(params, index))) ?? "";
}

export type BrandAssetImageSourceRole = "nail_work" | "style_reference" | "logo_asset" | "other_business";

export type BrandAssetImageSourceEntry = {
  url: string;
  index: number;
  tags: string[];
  role: BrandAssetImageSourceRole;
};

export type BrandAssetImageSourceBuckets = Record<BrandAssetImageSourceRole, BrandAssetImageSourceEntry[]>;

export function sourceRoleForBrandAssetTags(tags: string[]): BrandAssetImageSourceRole {
  const normalized = tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean);
  if (normalized.includes("style_reference") || normalized.includes("good_example")) return "style_reference";
  if (normalized.includes("logo") || normalized.includes("logo_or_ad") || normalized.includes("brand_logo")) {
    return "logo_asset";
  }
  if (isUsableWorkPhotoTags(normalized)) return "nail_work";
  return "other_business";
}

export function listBrandAssetImageSourceEntries(params: BrandAssetPhotoParams): BrandAssetImageSourceEntry[] {
  const images = normalizeBrandAssetImages(params.images);
  return images.map((url, index) => {
    const tags = tagsForBrandAssetImage(params, index);
    return {
      url,
      index,
      tags,
      role: sourceRoleForBrandAssetTags(tags),
    };
  });
}

export function bucketBrandAssetImagesBySource(params: BrandAssetPhotoParams): BrandAssetImageSourceBuckets {
  const buckets: BrandAssetImageSourceBuckets = {
    nail_work: [],
    style_reference: [],
    logo_asset: [],
    other_business: [],
  };

  for (const entry of listBrandAssetImageSourceEntries(params)) {
    buckets[entry.role].push(entry);
  }

  return buckets;
}
import { isUsableWorkPhotoTags as isUsableWorkPhotoTagSet } from "../../supabase/functions/_shared/brand-asset-rules.ts";
