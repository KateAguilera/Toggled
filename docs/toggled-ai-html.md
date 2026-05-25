# Toggled feed layouts, canonical fields, and `ai_html`

Toggled visuals are **React templates** (`src/components/templates/*` + `TemplateFrame`) rendered to a **single HTML document** on the server (`renderToStaticMarkup`) with **purged Tailwind CSS** inlined for HCTI / iframe preview. The editor iframe and PNG export use the **same** HTML path so preview and export cannot diverge.

## Canonical database columns (`creatives`)

| Column | Purpose |
|--------|--------|
| `toggled_layout_id` | `hero` \| `split` \| `type` \| `grid` \| `promo` \| `quote` |
| `toggled_theme_id` | `studio-minimal` \| `downtown-muse` \| `night-luxe` |
| `toggled_fields` | JSON: copy, image URLs, visibility flags (`ToggledFieldsV1` in `src/lib/toggledFields.ts`) |
| `layout_type` | Legacy / redundant slug `toggled:{layout}:{theme}`; still used for image assignment and until all readers use `toggled_*` |
| `ai_html` | **Derived cache** — full HTML document for HCTI, thumbnails, and legacy consumers. Refreshed when canonical fields change (e.g. save + `render-toggled-creative`). |

Migration: `20260522120000_add_toggled_canonical_columns.sql` (adds columns + backfills `toggled_layout_id` / `toggled_theme_id` from `layout_type` for `toggled:*` rows).

## Body / root markers

- `data-toggled-layout` / `data-toggled-theme` — layout + theme (on SSR wrapper `div`).
- `data-toggled-ssr="1"` — document produced by React SSR (editor injectors skip legacy V1 typography / arbitrary text colour overrides).
- `data-field="…"` — text / hero / logo / Instagram nodes for live iframe sync and `applyAiHtmlDataFieldPlainText` (same keys as `toggledDataFieldTextMap`).

## Database columns → template fields

`mergeToggledFieldsFromCreative` / `buildToggledFieldsFromCreativeRow` in `src/lib/toggledFields.ts` merge `toggled_fields` JSON with `header_text`, `description_text`, `cta_text`, `intro_text`, `content_text`, `label_text`, images, and `show_*` flags.

The **`[data-field]`** plain-text map for iframe / export merge stays in:

- Frontend: `src/lib/toggledLayoutRegistry.ts` → `toggledDataFieldTextMap`
- Edge (Deno): `supabase/functions/_shared/toggled-deno-helpers.ts` → `toggledDataFieldTextMap` (**must stay in sync**)

## SSR bundle (edge)

- Build: `npm run build:toggled-ssr` → `supabase/functions/_dist/toggled-ssr.mjs` + `toggled-export.css`
- Entry: `src/server/toggled-ssr-entry.ts` (re-exports `renderToggledDocument`, `renderToggledCreativeDbRow`, field helpers)
- Tailwind scope: `tailwind.toggled-ssr.config.ts` (templates + server + themes + `cn` util)

## Edge functions

- **`render-toggled-creative`** — Auth + workspace ownership; `POST` `{ creativeId }` returns `{ html }`, or preview `POST` `{ workspaceId, toggled_layout_id, toggled_theme_id, toggled_fields?, business_name?, instagram_handle? }`.
- **`generate-creative-ai`** — Toggled path returns `html` plus `toggled_layout_id`, `toggled_theme_id`, `toggled_fields` for the client to persist.
- **`generate-campaign`** — After insert, toggled creatives get `ai_html` + `toggled_fields` populated via `renderToggledCreativeDbRow`.
- **`export-creative-ai-png`** — For toggled creatives, re-SSR from DB row before HCTI so export matches canonical fields.

Legacy coercion: **`coerceLegacyCampaignLayoutTypeToToggled`** / **`parseToggledLayoutType`** live in `supabase/functions/_shared/toggled-deno-helpers.ts`.

## Campaign definitions

See migration notes in prior revisions: `20260521120000_campaign_definitions_toggled_layout_types.sql` and `20260521140000_campaign_definitions_more_legacy_to_toggled.sql`.

## QA checklist

1. **FeedPreview (client React) vs iframe (SSR)** — acceptable font / image loading differences; structure and copy should match.
2. **Save → reload** — iframe matches last saved fields.
3. **Export PNG vs editor** — same HTML path for toggled canonical rows.
4. **Legacy V1** `ai_html` creatives without `data-toggled-ssr` unchanged.
