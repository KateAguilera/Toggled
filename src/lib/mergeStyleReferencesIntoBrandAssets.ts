import type { SupabaseClient } from "@supabase/supabase-js";

export function getStyleReferenceUrls(images: string[], tags: string[]): string[] {
  return images.filter((url, index) => (tags[index] ?? "lifestyle") === "style_reference" && !!url);
}

export function normalizeActiveStyleReferences(active: string[], styleRefs: string[]): string[] {
  const styleSet = new Set(styleRefs);
  const deduped = active.filter((url, index) => styleSet.has(url) && active.indexOf(url) === index);
  return deduped.slice(0, 3);
}

type BrandAssetsRow = {
  images: unknown;
  image_tags: unknown;
  image_tags_v2: unknown;
  style_reference_active_urls?: unknown;
};

/**
 * Appends style-reference image URLs to brand_assets (tags + optional active pin list), matching Brand DNA behaviour.
 */
export async function mergeStyleReferencesIntoBrandAssets(
  supabase: SupabaseClient,
  workspaceId: string,
  uploadedUrls: string[],
): Promise<{ error: Error | null }> {
  if (uploadedUrls.length === 0) {
    return { error: null };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("brand_assets")
    .select("images, image_tags, image_tags_v2, style_reference_active_urls")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (fetchErr) {
    return { error: new Error(fetchErr.message) };
  }

  const row = existing as BrandAssetsRow | null;
  const existingImages = Array.isArray(row?.images) ? (row!.images as string[]) : [];
  const existingTags = Array.isArray(row?.image_tags) ? (row!.image_tags as string[]) : [];
  const rawV2 = row?.image_tags_v2;

  while (existingTags.length < existingImages.length) {
    existingTags.push("lifestyle");
  }

  let baseTagsV2: string[][] = existingImages.map((_, i) => {
    if (Array.isArray(rawV2)) {
      const r = (rawV2 as unknown[])[i];
      if (Array.isArray(r)) {
        return r.filter((x): x is string => typeof x === "string");
      }
    }
    return [existingTags[i] ?? "lifestyle"];
  });

  const nextImages = [...existingImages, ...uploadedUrls];
  const nextTags = [...existingTags, ...uploadedUrls.map(() => "style_reference")];
  const nextTagsV2 = [...baseTagsV2, ...uploadedUrls.map(() => ["style_reference"])];

  while (nextTags.length < nextImages.length) nextTags.push("lifestyle");
  while (nextTagsV2.length < nextImages.length) nextTagsV2.push(["lifestyle"]);

  const styleRefs = getStyleReferenceUrls(nextImages, nextTags);
  const prevActive = Array.isArray(row?.style_reference_active_urls)
    ? (row!.style_reference_active_urls as string[]).filter((u): u is string => typeof u === "string" && u.length > 0)
    : [];
  const nextActive = normalizeActiveStyleReferences([...prevActive, ...uploadedUrls], styleRefs);

  const payload: Record<string, unknown> = {
    workspace_id: workspaceId,
    images: nextImages,
    image_tags: nextTags.slice(0, nextImages.length),
    image_tags_v2: nextTagsV2.slice(0, nextImages.length),
    style_reference_active_urls: nextActive,
  };

  const initial = await supabase.from("brand_assets").upsert(payload, { onConflict: "workspace_id" });
  if (!initial.error) {
    return { error: null };
  }

  const message = initial.error.message?.toLowerCase?.() ?? "";
  if (!message.includes("style_reference_active_urls")) {
    return { error: new Error(initial.error.message) };
  }

  const fallback = { ...payload };
  delete fallback.style_reference_active_urls;
  const retry = await supabase.from("brand_assets").upsert(fallback, { onConflict: "workspace_id" });
  if (retry.error) {
    return { error: new Error(retry.error.message) };
  }
  return { error: null };
}
