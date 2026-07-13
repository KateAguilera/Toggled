import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const ONBOARDING_PAGE = "src/pages/Onboarding.tsx";
const source = readFileSync(join(ROOT, ONBOARDING_PAGE), "utf8");

function fail(message) {
  console.error("Onboarding real-photo confirmation guard failed.");
  console.error(message);
  process.exit(1);
}

const requiredMarkers = [
  "const hasRevealWorkPhoto = selectedRevealImageUrl.trim().length > 0;",
  "Add one nail photo to confirm",
  "Toggled can use references to understand your style, but the confirmed sample needs a real work photo.",
  "disabled={finishing || !hasRevealWorkPhoto}",
  "{hasRevealWorkPhoto ? \"Looks good\" : \"Add a nail photo to confirm\"}",
  "Your brand sample needs to use one of your real work photos before you confirm it.",
  'normalizeUploadedWorkPhotoTagsForHeroPool(["nail_set", "recent_work"])',
  "Add 3-10 real nail photos if you have them.",
  "Apply the brand_card migration before finishing setup so weekly packs have a confirmed identity to use.",
  "layoutFamily: String(s?.layout_family || getBrandCardPreset(selectedPresetId).card.preferredLayoutStyle || \"\")",
  'const DEFAULT_PRESET_ID: BrandCardPresetId = "minimal-luxe";',
  "const [selectedPresetId, setSelectedPresetId] = useState<BrandCardPresetId>(DEFAULT_PRESET_ID);",
  "brandCardToBrandOverrides",
  "const onboardingPreviewBrandCard = useMemo(",
  "brandCardToBrandOverrides(onboardingPreviewBrandCard)",
];

for (const marker of requiredMarkers) {
  if (!source.includes(marker)) {
    fail(`Missing required marker: ${marker}`);
  }
}

const migrationMessageIndex = source.indexOf("Apply the brand_card migration before finishing setup");
const workspaceCompleteIndex = source.indexOf(".update({ onboarding_completed: true })", migrationMessageIndex);
const guardedBlock = source.slice(migrationMessageIndex, workspaceCompleteIndex);
if (!guardedBlock.includes("return;")) {
  fail("Onboarding must not mark setup complete when BrandCard persistence is unavailable.");
}

if (source.includes("Skip for now")) {
  fail("MVP onboarding must not offer a no-photo skip path before confirming BrandCard.");
}

const revealOverridesIndex = source.indexOf("const revealOverrides = useMemo(");
const revealImageIndex = source.indexOf("const selectedRevealImageUrl = useMemo(", revealOverridesIndex);
if (revealOverridesIndex === -1 || revealImageIndex === -1) {
  fail("Could not locate onboarding reveal override block.");
}
const revealOverrideBlock = source.slice(revealOverridesIndex, revealImageIndex);
if (revealOverrideBlock.includes("brandThemeCache") || revealOverrideBlock.includes("cacheToOverrides")) {
  fail("Onboarding reveal previews must render from the proposed BrandCard, not the legacy style cache.");
}

console.log("Onboarding real-photo confirmation guard passed");
