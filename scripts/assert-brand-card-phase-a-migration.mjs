import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const migration = readFileSync(
  join(ROOT, "supabase/migrations/20260622090000_add_brand_card_phase_a.sql"),
  "utf8",
);
const gateA1 = readFileSync(join(ROOT, "scripts/verify-brand-card-gate-a1.sql"), "utf8");

function fail(message) {
  console.error(`Phase A BrandCard migration guard failed: ${message}`);
  process.exit(1);
}

function requireIncludes(source, needle, label) {
  if (!source.includes(needle)) fail(`missing ${label}: ${needle}`);
}

requireIncludes(migration, "ADD COLUMN IF NOT EXISTS brand_card jsonb", "brand_card column");
requireIncludes(migration, "ADD COLUMN IF NOT EXISTS brand_card_confirmed_at timestamptz", "confirmation timestamp column");
requireIncludes(migration, "CREATE TABLE IF NOT EXISTS public.runtime_config", "runtime_config table");
requireIncludes(migration, "VALUES ('brand_source', 'legacy')", "brand_source legacy default");
requireIncludes(migration, "CREATE TABLE IF NOT EXISTS public.brand_card_backfill_audit", "backfill audit table");
requireIncludes(migration, "brand_card_backfill_audit_workspace_key", "one audit row per workspace constraint");
requireIncludes(migration, "AND (us.beta_user = true OR us.account_status = 'subscribed')", "active workspace subscription scope");
requireIncludes(migration, "w.onboarding_completed = true", "active workspace onboarding scope");
requireIncludes(migration, "ON CONFLICT (workspace_id) DO NOTHING;", "pre-backfill brand_assets insert");
requireIncludes(migration, "CASE WHEN lp.profile IS NULL THEN 'missing_legacy_profile' END", "missing profile audit reason");
requireIncludes(migration, "CASE WHEN COALESCE(lp.profile->>'fontFamily', s.font_family) IS NULL THEN 'font_defaulted' END", "font fallback audit reason");
requireIncludes(migration, "CASE WHEN COALESCE(lp.profile->>'accentColor', s.preferred_on_image_text_colour, s.primary_colour) IS NULL THEN 'accent_defaulted' END", "accent fallback audit reason");
requireIncludes(migration, "CASE WHEN lp.profile->>'backgroundColor' IS NULL THEN 'background_defaulted' END", "background fallback audit reason");
requireIncludes(migration, "CASE WHEN lp.profile->>'textColor' IS NULL THEN 'ink_defaulted' END", "ink fallback audit reason");
requireIncludes(migration, "RETURN 'font_cormorant';", "Cormorant font id resolution");
requireIncludes(migration, "RETURN 'font_montserrat';", "Montserrat font id resolution");
requireIncludes(migration, "RETURN 'font_oswald';", "Oswald font id resolution");
requireIncludes(migration, "'labelFontId', public.toggled_brand_card_font_id", "resolved label font id");
requireIncludes(migration, "'overall', CASE WHEN lp.profile IS NULL THEN 45 ELSE 80 END", "confidence overall score");
requireIncludes(migration, "'#6F625D'", "neutral fallback 1");
requireIncludes(migration, "'#DED3CC'", "neutral fallback 2");
requireIncludes(migration, "'#F7F1EA'", "neutral fallback 3");

if (migration.includes("assets_upsert AS")) {
  fail("missing brand_assets rows must be inserted before the backfill CTE, not as a sibling CTE");
}

const insertIndex = migration.indexOf("INSERT INTO public.brand_assets (workspace_id)");
const backfillWithIndex = migration.indexOf("WITH active_workspaces AS");
if (insertIndex === -1 || backfillWithIndex === -1 || insertIndex > backfillWithIndex) {
  fail("brand_assets rows must be created before the backfill WITH statement");
}

const updatedCardsIndex = migration.indexOf("updated_cards AS");
const appliedIndex = migration.indexOf("applied AS");
const auditInsertIndex = migration.indexOf("INSERT INTO public.brand_card_backfill_audit");
if (updatedCardsIndex === -1 || appliedIndex === -1 || auditInsertIndex === -1) {
  fail("missing updated_cards/applied/audit CTE chain");
}
if (!(updatedCardsIndex < appliedIndex && appliedIndex < auditInsertIndex)) {
  fail("audit insert must use the applied backfill CTE so fallback reasons match written cards");
}

const auditBlock = migration.slice(auditInsertIndex);
requireIncludes(auditBlock, "fallback_reasons = EXCLUDED.fallback_reasons", "idempotent audit fallback reason update");
requireIncludes(auditBlock, "brand_card = EXCLUDED.brand_card", "idempotent audit card update");

requireIncludes(gateA1, "workspace_id_mismatch", "Gate A1 workspace/card mismatch check");
requireIncludes(gateA1, "invalid_palette_neutrals", "Gate A1 neutral palette check");
requireIncludes(gateA1, ") < 3", "Gate A1 minimum neutral count");
requireIncludes(gateA1, "invalid_heading_font_id", "Gate A1 heading font check");
requireIncludes(gateA1, "invalid_label_font_id", "Gate A1 label font check");
requireIncludes(gateA1, "invalid_confidence", "Gate A1 confidence check");
requireIncludes(gateA1, "{confidence,overall}", "Gate A1 confidence overall check");
requireIncludes(gateA1, "PASS", "Gate A1 pass status");
requireIncludes(gateA1, "FROM public.brand_card_backfill_audit", "Gate A1 audit review list");

console.log("Phase A BrandCard migration guard passed");
