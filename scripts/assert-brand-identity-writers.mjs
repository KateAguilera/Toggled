import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const SEARCH_ROOTS = ["src", "supabase/functions"];
const ALLOWED_BRAND_CARD_WRITERS = new Set([
  "src/pages/BrandDNA.tsx",
  "src/pages/Onboarding.tsx",
  "src/lib/saveBrandCard.ts",
]);
const EXCLUDED_SUFFIXES = [
  ".test.ts",
  ".test.tsx",
  ".d.ts",
];
const EXCLUDED_PATHS = new Set([
  "src/integrations/supabase/types.ts",
  "supabase/functions/_shared/brand-card.ts",
]);
const BRAND_CARD_WRITE_KEYS = [
  "brand_card",
  "brand_card_confirmed_at",
  "brand_card_derived_at",
  "brand_card_source",
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (name === "node_modules" || name === "_dist") continue;
      out.push(...walk(path));
    } else if (/\.(ts|tsx|js|mjs)$/.test(name)) {
      out.push(path);
    }
  }
  return out;
}

function isExcluded(relPath) {
  return EXCLUDED_PATHS.has(relPath) || EXCLUDED_SUFFIXES.some((suffix) => relPath.endsWith(suffix));
}

function mutationBlocks(source) {
  const blocks = [];
  const mutationStart = /\.from\(["']brand_assets["']\)[\s\S]{0,500}?\.(?:upsert|update)\s*\(/g;
  let match;
  while ((match = mutationStart.exec(source)) !== null) {
    const start = match.index;
    const rest = source.slice(start);
    const end = rest.search(/\n\s*\)\s*;|\n\s*;\s*$/);
    blocks.push(source.slice(start, end === -1 ? start + rest.length : start + end));
  }
  return blocks;
}

function blockHasBrandCardWrite(block) {
  return BRAND_CARD_WRITE_KEYS.some((key) => new RegExp(`\\b${key}\\s*:`).test(block));
}

function lineNumberForIndex(source, index) {
  return source.slice(0, index).split(/\r?\n/).length;
}

const violations = [];

for (const root of SEARCH_ROOTS) {
  for (const file of walk(join(ROOT, root))) {
    const relPath = relative(ROOT, file);
    if (isExcluded(relPath)) continue;
    const source = readFileSync(file, "utf8");
    for (const block of mutationBlocks(source)) {
      if (!blockHasBrandCardWrite(block)) continue;
      if (ALLOWED_BRAND_CARD_WRITERS.has(relPath)) continue;
      const index = source.indexOf(block);
      const preview = block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => BRAND_CARD_WRITE_KEYS.some((key) => new RegExp(`\\b${key}\\s*:`).test(line))) ?? "brand_card mutation";
      violations.push(`${relPath}:${lineNumberForIndex(source, index)}: ${preview}`);
    }
  }
}

if (violations.length > 0) {
  console.error("Unexpected BrandCard writer(s) found.");
  console.error("Only BrandDNA and Onboarding may write brand_card fields before an explicit governance change.");
  console.error(violations.join("\n"));
  process.exit(1);
}

console.log("BrandCard writer guard passed");
