import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { brandCardToBrandOverrides } from "@/lib/brandCard";
import { BRAND_CARD_PRESETS, createBrandCardFromPreset } from "@/lib/brandCardPresets";
import { saveCanonicalBrandCard } from "@/lib/saveBrandCard";
import { formatToggledLayoutType, type ToggledLayoutId, type ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import { syncToggledFieldsFromCreative } from "@/lib/toggledFields";
import { renderToggledDocument } from "@/server/renderToggledDocument";

const expectedPackIds = ["minimal-luxe", "soft-pink-studio", "bold-glam", "clean-clinic"] as const;
const layoutByPack: Record<string, ToggledLayoutId> = {
  "minimal-luxe": "photo",
  "soft-pink-studio": "slots",
  "bold-glam": "voucher",
  "clean-clinic": "menu",
};
const themeByPack: Record<string, ToggledThemeId> = {
  "minimal-luxe": "editorial-luxury",
  "soft-pink-studio": "downtown-muse",
  "bold-glam": "night-luxe",
  "clean-clinic": "studio-minimal",
};

const bundledCss = readFileSync(resolve("supabase/functions/_dist/toggled-export.css"), "utf8");
const realPhotoUrl = "./docs/visual-proof/phase3-vibe-packs/real-nail-photo.jpg";

function createMockSupabase() {
  const calls: unknown[] = [];
  return {
    calls,
    from(table: string) {
      assert.equal(table, "brand_assets");
      return {
        upsert(payload: unknown, options: unknown) {
          calls.push({ table, payload, options });
          return Promise.resolve({ error: null });
        },
      };
    },
  };
}

for (const expectedId of expectedPackIds) {
  const preset = BRAND_CARD_PRESETS.find((item) => item.id === expectedId);
  assert.ok(preset, `Missing preset ${expectedId}`);
  const card = createBrandCardFromPreset(preset, {
    workspaceId: `phase4-${expectedId}`,
    brandName: "Luna Nail Studio",
    instagramHandle: "lunanailstudio",
    confirmedAt: "2026-07-07T10:30:00.000Z",
    now: "2026-07-07T10:30:00.000Z",
  });

  assert.equal(card.metadata.vibePackId, expectedId);
  assert.equal(card.metadata.presetId, expectedId);
  assert.equal(card.metadata.source, "style_preset");
  assert.equal(card.metadata.sourceInputs?.vibePackId, expectedId);

  const mockSupabase = createMockSupabase();
  await saveCanonicalBrandCard(mockSupabase as never, {
    workspaceId: `phase4-${expectedId}`,
    card,
    confirmedAt: "2026-07-07T10:30:00.000Z",
    source: "style_preset",
  });
  const call = mockSupabase.calls[0] as {
    payload: {
      brand_card_source?: string;
      brand_card?: { metadata?: Record<string, unknown> };
    };
  };
  assert.equal(call.payload.brand_card_source, "user_confirmed");
  assert.equal(call.payload.brand_card?.metadata?.brandCardSourceColumn, "user_confirmed");

  const layoutId = layoutByPack[expectedId]!;
  const themeId = themeByPack[expectedId]!;
  const html = renderToggledDocument({
    layoutId,
    themeId,
    businessName: "Luna Nail Studio",
    bundledCss,
    brandOverrides: brandCardToBrandOverrides(card),
    fields: {
      title: "BIAB Infill",
      subtitle: "GBP 38 / 75 minutes / natural nail support",
      eyebrow: "Service menu",
      cta: "Book treatment",
      image: realPhotoUrl,
      images: [realPhotoUrl],
      instagramHandle: "lunanailstudio",
      businessName: "Luna Nail Studio",
      showHeader: true,
      showDescription: true,
      showCta: true,
      showLogo: true,
      showInstagramHandle: true,
    },
  });
  assert.match(html, new RegExp(`data-toggled-layout="${layoutId}"`));
  assert.match(html, new RegExp(`data-toggled-theme="${themeId}"`));
  assert.match(html, /BIAB Infill/);
  assert.match(html, /real-nail-photo\.jpg/);
}

const synced = syncToggledFieldsFromCreative({
  layout_type: formatToggledLayoutType("slots", "downtown-muse"),
  toggled_layout_id: "slots",
  toggled_theme_id: "downtown-muse",
  header_text: "Edited Slots This Week",
  description_text: "Tuesday 2pm / Friday 10am",
  cta_text: "Book the slot",
  background_image_url: "https://example.com/edited-nails.jpg",
  image_a_url: null,
  image_b_url: null,
  brand_logo_url: null,
  show_header: true,
  show_description: true,
  show_cta: true,
  show_logo: true,
  show_instagram_handle: true,
  instagram_handle: "lunanailstudio",
  toggled_fields: {
    title: "Old stale title",
    cta: "Old CTA",
    image: "https://example.com/old.jpg",
    generation: {
      source: "generate-campaign",
      vibePackId: "soft-pink-studio",
      postType: "availability_or_booking_post",
      selectedLayoutId: "slots",
      selectedPhotoUrl: "https://example.com/original-nails.jpg",
      captionText: "Original caption",
    },
    vibePackId: "soft-pink-studio",
    postType: "availability_or_booking_post",
  },
});

assert.ok(synced);
assert.equal(synced.title, "Edited Slots This Week");
assert.equal(synced.cta, "Book the slot");
assert.equal(synced.image, "https://example.com/edited-nails.jpg");
assert.equal(synced.generation?.vibePackId, "soft-pink-studio");
assert.equal(synced.generation?.postType, "availability_or_booking_post");
assert.equal(synced.vibePackId, "soft-pink-studio");
assert.equal(synced.postType, "availability_or_booking_post");

console.log("Phase 4 MVP smoke assertions passed.");
