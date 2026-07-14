import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const FILES = [
  "supabase/functions/render-toggled-creative/index.ts",
  "supabase/functions/export-creative-ai-png/index.ts",
];

function fail(message) {
  console.error("Render/export BrandCard source guard failed.");
  console.error(message);
  process.exit(1);
}

for (const file of FILES) {
  const source = readFileSync(join(ROOT, file), "utf8");
  if (!source.includes("resolveRenderBrandIdentityForWorkspace")) {
    fail(`${file} must use resolveRenderBrandIdentityForWorkspace for Toggled refreshes.`);
  }
  if (source.includes("resolveBrandOverridesForWorkspace")) {
    fail(`${file} must not call the global resolver directly for Toggled refreshes.`);
  }
  if (!source.includes("renderToggledCreativeDbRow")) {
    fail(`${file} is missing the Toggled render refresh call.`);
  }
}

const helper = readFileSync(join(ROOT, "supabase/functions/_shared/brand-card.ts"), "utf8");
const helperMarkers = [
  "export async function resolveRenderBrandIdentityForWorkspace",
  "brand_card, brand_card_confirmed_at",
  "if (renderBrandCard) {",
  "brandSource: 'brand_card'",
  "resolveBrandOverridesForWorkspace({",
];

for (const marker of helperMarkers) {
  if (!helper.includes(marker)) {
    fail(`Shared render identity helper missing marker: ${marker}`);
  }
}

console.log("Render/export BrandCard source guard passed");
