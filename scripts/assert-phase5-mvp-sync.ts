import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { syncToggledFieldsFromCreative } from "@/lib/toggledFields";
import { renderToggledDocument } from "@/server/renderToggledDocument";

const workspaceRoot = resolve(fileURLToPath(import.meta.url), "../..");
const read = (path: string) => readFileSync(resolve(workspaceRoot, path), "utf8");

const generateCampaignSource = read("supabase/functions/generate-campaign/index.ts");
const campaignReviewSource = read("src/pages/CampaignEditorRedirect.tsx");

for (const marker of [
  "generation: {",
  "vibePackId: draft.vibePackId",
  "vibePackName: activeVibePack.name",
  "postType: draft.postType",
  "role: draft.role",
  "goal: draft.goal",
  "selectedLayoutId: draft.layoutId",
  "layoutType: draft.layout_type",
  "toggledLayoutId: toggledSpec.layout",
  "toggledThemeId: toggledSpec.theme",
  "selectedPhotoUrl: draft.selectedPhotoUrls[0] ?? null",
  "selectedPhotoUrls: draft.selectedPhotoUrls",
  "captionText: caption",
  "editableFields: ['title', 'subtitle', 'cta', 'image', 'caption']",
  "rendererNotes: draft.rendererNotes",
  "realPhotoPolicy: 'uploaded_work_photos_only_no_ai_image_generation'",
  "toggled_fields: fieldsWithRecipe",
]) {
  assert.ok(generateCampaignSource.includes(marker), `generate-campaign missing metadata marker: ${marker}`);
}

for (const marker of [
  "syncToggledFieldsFromCreative",
  "syncCampaignReviewToggledFields",
  "toggled_fields: toggledFields",
  "ai_html: null",
  '"render-toggled-creative"',
  "refreshCanonicalAiHtml",
]) {
  assert.ok(campaignReviewSource.includes(marker), `Campaign review save path missing marker: ${marker}`);
}

const stalePhoto = "https://example.com/old-nails.jpg";
const editedPhoto = "https://example.com/edited-nails.jpg";
const generation = {
  source: "generate-campaign",
  presetId: "weekly-content-pack",
  campaignPresetId: "weekly-content-pack",
  vibePackId: "soft-pink-studio",
  vibePackName: "Soft Pink Studio",
  postType: "availability_or_booking_post",
  role: "booking",
  goal: "Fill two open appointments without inventing availability.",
  selectedLayoutId: "slots",
  layoutType: "toggled:slots:downtown-muse",
  toggledLayoutId: "slots",
  toggledThemeId: "downtown-muse",
  selectedPhotoUrl: stalePhoto,
  selectedPhotoUrls: [stalePhoto],
  captionText: "Original caption",
  editableFields: ["title", "subtitle", "cta", "image", "caption"],
  rendererNotes: "Use uploaded real nail photos only.",
  realPhotoPolicy: "uploaded_work_photos_only_no_ai_image_generation",
};

const synced = syncToggledFieldsFromCreative({
  layout_type: "toggled:slots:downtown-muse",
  toggled_layout_id: "slots",
  toggled_theme_id: "downtown-muse",
  header_text: "Soft pink BIAB slots",
  description_text: "Two calm appointments are open this week.",
  cta_text: "Book your set",
  background_image_url: editedPhoto,
  image_a_url: editedPhoto,
  image_b_url: null,
  brand_logo_url: null,
  show_header: true,
  show_description: true,
  show_cta: true,
  show_logo: true,
  show_instagram_handle: true,
  instagram_handle: "lunaphase5nails",
  toggled_fields: {
    title: "Your next set is waiting",
    subtitle: "Make this week easy to book.",
    cta: "Book now",
    image: stalePhoto,
    generation,
    vibePackId: "soft-pink-studio",
    postType: "availability_or_booking_post",
  },
});

assert.ok(synced, "Expected campaign review edit to produce synced Toggled fields");
assert.equal(synced.title, "Soft pink BIAB slots");
assert.equal(synced.subtitle, "Two calm appointments are open this week.");
assert.equal(synced.cta, "Book your set");
assert.equal(synced.image, editedPhoto);
assert.deepEqual(synced.generation, generation);
assert.equal(synced.generation?.vibePackId, "soft-pink-studio");
assert.equal(synced.generation?.selectedPhotoUrl, stalePhoto);
assert.deepEqual(synced.generation?.selectedPhotoUrls, [stalePhoto]);
assert.equal(synced.vibePackId, "soft-pink-studio");
assert.equal(synced.postType, "availability_or_booking_post");

const rendered = renderToggledDocument({
  layoutId: "slots",
  themeId: "downtown-muse",
  businessName: "Luna Phase 5 Nail Studio",
  fields: {
    ...synced,
    businessName: "Luna Phase 5 Nail Studio",
  },
});

assert.match(rendered, /Soft pink BIAB slots/);
assert.match(rendered, /Two calm appointments are open this week\./);
assert.match(rendered, /Book your set/);
assert.match(rendered, /edited-nails\.jpg/);
assert.doesNotMatch(rendered, /Your next set is waiting/);
assert.doesNotMatch(rendered, /old-nails\.jpg/);

console.log("Phase 5 MVP sync assertions passed.");
