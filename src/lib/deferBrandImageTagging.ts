import { supabase } from "@/integrations/supabase/client";
import { normalizeUploadedWorkPhotoTagsForHeroPool } from "../../supabase/functions/_shared/brand-asset-rules.ts";

/** Classify uploaded brand images in the background and patch tags on brand_assets. */
export function deferBrandImageTagging(workspaceId: string, newUrls: string[]): void {
  if (newUrls.length === 0) return;

  void (async () => {
    try {
      const tagResults = await Promise.all(
        newUrls.map(async (imageUrl) => {
          try {
            const { data } = await supabase.functions.invoke("classify-image-tag", {
              body: { imageUrl },
            });
            const tags =
              data?.tags && Array.isArray(data.tags) ? (data.tags as string[]) : (["lifestyle"] as string[]);
            return { imageUrl, tags: normalizeUploadedWorkPhotoTagsForHeroPool(tags) };
          } catch {
            return { imageUrl, tags: normalizeUploadedWorkPhotoTagsForHeroPool(["context_only", "minimal"]) };
          }
        }),
      );

      const { data: existing, error: fetchErr } = await supabase
        .from("brand_assets")
        .select("images, image_tags, image_tags_v2")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (fetchErr) return;

      const imgs = Array.isArray(existing?.images) ? (existing!.images as string[]) : [];
      const prevTags = Array.isArray(existing?.image_tags) ? (existing!.image_tags as string[]) : [];
      const rawV2 = existing?.image_tags_v2;

      let mergedV2: string[][] = [];
      if (Array.isArray(rawV2)) {
        for (const row of rawV2 as unknown[]) {
          if (Array.isArray(row)) {
            mergedV2.push(row.filter((x): x is string => typeof x === "string"));
          }
        }
      }
      while (mergedV2.length < imgs.length) mergedV2.push(["lifestyle"]);
      while (prevTags.length < imgs.length) prevTags.push("lifestyle");

      const nextTags = [...prevTags];
      const nextTagsV2 = mergedV2.map((row) => [...row]);

      for (const { imageUrl, tags } of tagResults) {
        const idx = imgs.indexOf(imageUrl);
        if (idx < 0) continue;
        nextTags[idx] = typeof tags[0] === "string" ? tags[0] : "lifestyle";
        nextTagsV2[idx] = tags.length > 0 ? [...tags] : ["lifestyle"];
      }

      await supabase.from("brand_assets").upsert(
        {
          workspace_id: workspaceId,
          images: imgs,
          image_tags: nextTags.slice(0, imgs.length),
          image_tags_v2: nextTagsV2.slice(0, imgs.length),
        },
        { onConflict: "workspace_id" },
      );
    } catch {
      // Defaults already saved; classification is best-effort.
    }
  })();
}
