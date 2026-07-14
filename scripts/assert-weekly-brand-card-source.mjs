import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const CAMPAIGN_FUNCTION = "supabase/functions/generate-campaign/index.ts";
const source = readFileSync(join(ROOT, CAMPAIGN_FUNCTION), "utf8");

function fail(message) {
  console.error("Weekly BrandCard source guard failed.");
  console.error(message);
  process.exit(1);
}

function indexOfRequired(needle, label = needle) {
  const index = source.indexOf(needle);
  if (index === -1) fail(`Missing required weekly identity marker: ${label}`);
  return index;
}

const readinessIndex = indexOfRequired(
  "const weeklyBrandReadiness = assertWeeklyBrandReadiness({",
  "weekly readiness gate",
);
const cardExtractionIndex = indexOfRequired(
  "const confirmedBrandCard = weeklyBrandReadiness?.brandCard ?? null;",
  "weekly confirmed BrandCard extraction",
);
const summaryIndex = indexOfRequired(
  "const confirmedBrandIdentitySummary = summarizeConfirmedBrandIdentity(activeBrandCard);",
  "confirmed BrandCard prompt summary",
);
const weeklyBranchIndex = indexOfRequired("if (confirmedBrandCard) {", "confirmed BrandCard branch");
const weeklyBranchEndIndex = source.indexOf("} else {", weeklyBranchIndex);
if (weeklyBranchEndIndex === -1) {
  fail("Could not find the non-weekly resolver branch after the confirmed BrandCard branch.");
}

if (!(readinessIndex < cardExtractionIndex && cardExtractionIndex < weeklyBranchIndex && weeklyBranchIndex < summaryIndex)) {
  fail("Weekly generation must validate BrandCard readiness before branching, then summarise the active identity.");
}

const weeklyBranch = source.slice(weeklyBranchIndex, weeklyBranchEndIndex);
if (!weeklyBranch.includes("brandCardToBrandOverrides(confirmedBrandCard")) {
  fail("Weekly packs must render from brandCardToBrandOverrides(confirmedBrandCard).");
}
if (weeklyBranch.includes("resolveBrandOverridesForWorkspace")) {
  fail("Weekly packs must not use the legacy/flag resolver branch.");
}

const resolverIndex = source.indexOf("resolveBrandOverridesForWorkspace", weeklyBranchEndIndex);
if (resolverIndex === -1) {
  fail("Missing non-weekly resolver fallback; rollback/parity path may have been removed accidentally.");
}

const downstreamUses = [
  "activeBrandCard?.brandName",
  "activeBrandCard?.logoUrl",
  "layoutFamilyToToggledThemeId(activeBrandCard.preferredLayoutStyle)",
  "const activeVibePack = readVibePackContext(activeBrandCard);",
  "const isVibeWeeklyPack = Boolean(activeBrandCard && isWeeklyPackPreset(presetId));",
  "const weeklyWorkPhotoOnly = Boolean(confirmedBrandCard);",
  "? filterUsableWorkPhotoAssets(",
  "identity_source: 'brand_card'",
  "style_reference_key_match:",
  "usable_work_photo_count:",
  "if (activeBrandCard && !backgroundImageUrl && !imageAUrl && !imageBUrl)",
  "did not receive an uploaded nail work photo.",
  "background_source: activeBrandCard ? 'brand_assets'",
  "resolveVisualRecipeId(campaignBrandOverrides?.visualWorldId",
  "realPhotoPolicy: 'uploaded_work_photos_only_no_ai_image_generation'",
  "Treat the confirmed Brand Identity as read-only context",
  "Do not generate layout code, CSS, HTML, image prompts, or one-off visual systems",
];

for (const marker of downstreamUses) {
  if (!source.includes(marker)) {
    fail(`Weekly render path is missing downstream BrandCard marker: ${marker}`);
  }
}

const WEEKLY_MODAL = "src/components/GenerateWeekModal.tsx";
const modalSource = readFileSync(join(ROOT, WEEKLY_MODAL), "utf8");
const modalMarkers = [
  'import { countUsableWorkPhotos } from "@/lib/brandAssetPhotos";',
  'import { parseBrandCard } from "@/lib/brandCard";',
  '.select("brand_card, brand_card_confirmed_at, images, image_tags, image_tags_v2, style_reference_active_urls")',
  "const hasValidBrandIdentity = hasConfirmedBrandIdentity && !brandReadiness.invalidBrandCard && !brandReadiness.staleBrandCard;",
  "styleReferenceInputsMatch(data?.brand_card, activeStyleReferenceUrls)",
  "const hasUsablePhotos = brandReadiness.workPhotoCount + imageFiles.length > 0;",
  "Confirm your brand identity first",
  "Add a nail photo",
  "We could not upload your nail photo. Try again before generating this week.",
  "We could not save your uploaded nail photo to your brand library. Try again before generating this week.",
  'image_tags: mergedTags',
  'image_tags_v2: mergedV2',
  'callEdgeFunction<GenerateCampaignResult>("generate-campaign", requestPayload)',
];

for (const marker of modalMarkers) {
  if (!modalSource.includes(marker)) {
    fail(`Weekly modal preflight is missing marker: ${marker}`);
  }
}

const uploadFailureIndex = modalSource.indexOf("We could not upload your nail photo. Try again before generating this week.");
const requestPayloadIndex = modalSource.indexOf("const requestPayload = {");
const generationCallIndex = modalSource.indexOf('callEdgeFunction<GenerateCampaignResult>("generate-campaign", requestPayload)');
if (
  uploadFailureIndex === -1 ||
  requestPayloadIndex === -1 ||
  generationCallIndex === -1 ||
  uploadFailureIndex > requestPayloadIndex ||
  requestPayloadIndex > generationCallIndex
) {
  fail("Weekly modal must fail before campaign generation when required uploaded photos did not upload.");
}
const weeklyRequestPayload = modalSource.slice(requestPayloadIndex, generationCallIndex);
if (weeklyRequestPayload.includes("opportunityId")) {
  fail("GenerateWeekModal must not opt the canonical weekly flow into the Radar schema.");
}

const campaignInsertStart = indexOfRequired(
  "const campaignInsert: Record<string, unknown> = {",
  "campaign insert payload",
);
const campaignInsertEnd = source.indexOf(".from('campaigns')", campaignInsertStart);
if (campaignInsertEnd === -1) {
  fail("Could not find the campaign insert after the canonical payload.");
}
const campaignInsertSection = source.slice(campaignInsertStart, campaignInsertEnd);
if (campaignInsertSection.includes("opportunity_id:")) {
  fail("Canonical weekly campaign inserts must not include opportunity_id unconditionally.");
}
for (const marker of [
  "if (opportunityId) {",
  "campaignInsert.opportunity_id = opportunityId;",
  "campaignInsert.campaign_angle = opportunityAngle;",
  "campaignInsert.trend_context = opportunityWhy;",
]) {
  if (!campaignInsertSection.includes(marker)) {
    fail(`Optional Radar metadata guard is missing marker: ${marker}`);
  }
}

const APP = "src/App.tsx";
const appSource = readFileSync(join(ROOT, APP), "utf8");
const HOME = "src/pages/Home.tsx";
const homeSource = readFileSync(join(ROOT, HOME), "utf8");
const CAMPAIGNS = "src/pages/Campaigns.tsx";
const campaignsSource = readFileSync(join(ROOT, CAMPAIGNS), "utf8");
const CAMPAIGN_LIBRARY_DETAIL = "src/pages/CampaignLibraryDetail.tsx";
const campaignLibraryDetailSource = readFileSync(join(ROOT, CAMPAIGN_LIBRARY_DETAIL), "utf8");
const canonicalFrontendSources = [
  [APP, appSource],
  [HOME, homeSource],
  [CAMPAIGNS, campaignsSource],
  [CAMPAIGN_LIBRARY_DETAIL, campaignLibraryDetailSource],
];
const forbiddenCanonicalImports = [
  "./pages/BrandLayoutLibraryProof",
  "./pages/BrandSavedLayoutProof",
  "./pages/ThisWeek",
  "./pages/ContentLab",
  "./pages/Create",
  "./pages/FeedPreviewPage",
  "./pages/TemplatePreviewPage",
  "@/actions/campaignOpportunities",
  "@/components/admin/AdminCampaignConceptsTab",
  "@/components/templates/LayoutSpecPreviewFrame",
  "@/hooks/useGenerateCustomPostFromIdea",
  "@/lib/brandLayoutLibrary",
  "@/types/campaignOpportunity",
];

for (const [path, canonicalSource] of canonicalFrontendSources) {
  for (const forbiddenImport of forbiddenCanonicalImports) {
    if (canonicalSource.includes(forbiddenImport)) {
      fail(`${path} statically imports quarantined prototype code: ${forbiddenImport}`);
    }
  }
}

for (const redirectPath of [
  'path="/workspaces/:workspaceId/content-lab"',
  'path="/workspaces/:workspaceId/this-week"',
  'path="/workspaces/:workspaceId/create-content"',
]) {
  if (!appSource.includes(redirectPath)) {
    fail(`Compatibility redirect is missing from the canonical route table: ${redirectPath}`);
  }
}

console.log("Weekly BrandCard source guard passed");
