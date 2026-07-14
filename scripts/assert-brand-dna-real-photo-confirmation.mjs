import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const BRAND_DNA_PAGE = "src/pages/BrandDNA.tsx";
const source = readFileSync(join(ROOT, BRAND_DNA_PAGE), "utf8");

function fail(message) {
  console.error("BrandDNA real-photo confirmation guard failed.");
  console.error(message);
  process.exit(1);
}

const requiredMarkers = [
  "listUsableWorkPhotos,",
  "const brandLookUsableWorkImages = useMemo(",
  "listUsableWorkPhotos({",
  "const hasBrandLookWorkPhoto = brandLookUsableWorkImages.length > 0;",
  "Confirming Brand Identity needs a sample that uses your real work, not references or demo photos.",
  "disabled={!proposedBrandCard || brandIdentityConfirming || !hasBrandLookWorkPhoto}",
  "Add nail photo to confirm",
  "Using neutral demo photos for preview only. Add a nail work photo before confirming Brand Identity.",
  "normalizeUploadedWorkPhotoTagsForHeroPool,",
  "tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);",
  "Photos of your nail work",
  "brandCardToBrandOverrides,",
  "buildBrandCardFromVisualProfile,",
  "type BrandCard,",
  'import { layoutFamilyToThemeId } from "@/themes";',
  "const proposedBrandCard = useMemo(",
  "brandCardToBrandOverrides(proposedBrandCard",
  "layoutFamilyToThemeId(proposedBrandCard?.preferredLayoutStyle ?? layoutFamily)",
  "const savedProfileCard = buildBrandCardFromVisualProfile({",
  'source: "user_edit"',
  "const refreshedCard = buildBrandCardFromVisualProfile({",
  "must not write brand_card or clear",
  "if (!brandIdentityConfirmed) {",
  "setBrandCard(refreshedCard);",
];

for (const marker of requiredMarkers) {
  if (!source.includes(marker)) {
    fail(`Missing required marker: ${marker}`);
  }
}

const confirmIndex = source.indexOf("const confirmBrandIdentity = async () => {");
const saveIndex = source.indexOf("const confirmedAt = new Date().toISOString();", confirmIndex);
if (confirmIndex === -1 || saveIndex === -1) {
  fail("Could not locate BrandDNA confirmation flow.");
}

const confirmationGuard = source.slice(confirmIndex, saveIndex);
if (!confirmationGuard.includes("if (!hasBrandLookWorkPhoto)")) {
  fail("BrandDNA must block confirmation before saving when no usable work photo exists.");
}

const firstNormalizerUse = source.indexOf("tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);");
const secondNormalizerUse = source.indexOf("tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);", firstNormalizerUse + 1);
if (firstNormalizerUse === -1 || secondNormalizerUse === -1) {
  fail("BrandDNA must normalize both direct image uploads and manual-save image uploads as work photos.");
}

const overridesIndex = source.indexOf("const brandLookOverrides = useMemo(");
const themeIndex = source.indexOf("const brandLookThemeId = useMemo(", overridesIndex);
if (overridesIndex === -1 || themeIndex === -1) {
  fail("Could not locate BrandDNA preview override block.");
}
const overrideBlock = source.slice(overridesIndex, themeIndex);
if (overrideBlock.includes("profileToBrandOverrides")) {
  fail("BrandDNA preview overrides must render from the proposed BrandCard, not the loose visual profile.");
}

const manualSaveIndex = source.indexOf("const handleManualSave = async () => {");
const manualSaveEndIndex = source.indexOf("const handleReset = () => {", manualSaveIndex);
if (manualSaveIndex === -1 || manualSaveEndIndex === -1) {
  fail("Could not locate BrandDNA manual save flow.");
}
const manualSaveBlock = source.slice(manualSaveIndex, manualSaveEndIndex);
const savedCardIndex = manualSaveBlock.indexOf("const savedProfileCard = buildBrandCardFromVisualProfile({");
const loadIndex = manualSaveBlock.indexOf("await loadExistingData();");
if (savedCardIndex === -1 || loadIndex === -1 || savedCardIndex > loadIndex) {
  fail("BrandDNA manual save must clear confirmed BrandCard before reloading saved data.");
}
for (const marker of [
  "const preservedConfirmedAt =",
  "brandCardConfirmedAt && brandCardMatchesActiveStyleReferences",
  "setBrandCardConfirmedAt(preservedConfirmedAt);",
  "confirmedAt: preservedConfirmedAt,",
  'source: preservedConfirmedAt ? "user_confirmed" : "user_edit",',
]) {
  if (!manualSaveBlock.includes(marker)) {
    fail(`BrandDNA manual save is missing confirmation-preservation marker: ${marker}`);
  }
}

console.log("BrandDNA real-photo confirmation guard passed");
