# MVP Cleanup Inventory

Last updated: 2026-07-13

Purpose: classify the current dirty working tree without deleting, reverting, deploying, or changing production data. This inventory keeps the Brand DNA / BrandCard / weekly-content MVP path as the active direction.

## Summary

- Baseline compile gate: `npx tsc --noEmit` passes.
- Final compile gate after cleanup docs and SSR rebuild: `npx tsc --noEmit` passes.
- Active product direction: confirmed BrandCard, usable nail-work photos, Brand DNA confirmation, weekly generation readiness, and Toggled render/export.
- Canonical route closure: Home, Brand, Campaigns, Campaign Review, Creative Editor, onboarding, and supporting workspace/settings routes.
- Quarantined prototype source is retained in the worktree but is not statically imported by `App.tsx`, `Home.tsx`, `Campaigns.tsx`, or `CampaignLibraryDetail.tsx`.
- Weekly generation does not send `opportunityId`; `generate-campaign` only reads or writes Radar tables/columns when an explicit Radar caller supplies one.
- The worktree still has 104 untracked `git status` entries because nothing was deleted. The measured canonical Vite graph uses 24 individual untracked source files, and none of the quarantined proof/ThisWeek/Radar/custom-post files are in that graph.
- Approval-gated hazards: `.env`, `supabase/.temp/*`, tracked generated bundles, production migrations, edge deploys, and any deletion/untracking.
- Reviewed stale candidate: `1.0/brand-spark-ai-51/src/components/DownloadButton.tsx` is tracked, unchanged, and not imported by the app. The active component is `src/components/DownloadButton.tsx`.

## Bucket 1: MVP Source To Keep

These paths are source code for the current MVP direction and should stay in the commit set unless a later review finds a specific bug.

```text
src/App.tsx
src/components/AppLayout.tsx
src/components/CampaignPlanningModal.tsx
src/components/ExportDialog.tsx
src/components/ExportProgressPanel.tsx
src/components/GenerateWeekModal.tsx
src/components/WorkspaceAccessGate.tsx
src/components/WorkspaceChromeNav.tsx
src/components/preview/ToggledTemplateCells.tsx
src/components/templates/BeautyPurposeLayouts.tsx
src/components/templates/EditorialSplit.tsx
src/components/templates/HeroCampaign.tsx
src/components/templates/MoodboardGrid.tsx
src/components/templates/PromoCard.tsx
src/components/templates/QuotePost.tsx
src/components/templates/SpecLayoutRenderer.tsx
src/components/templates/TemplateFrame.tsx
src/components/templates/TypographyPost.tsx
src/components/templates/index.ts
src/components/templates/templateTypography.ts
src/config/campaignDefinitions.ts
src/index.css
src/integrations/supabase/types.ts
src/layouts/AdminLayout.tsx
src/lib/brandAssetPhotos.ts
src/lib/brandCard.ts
src/lib/brandCardPresets.ts
src/lib/brandVisualProfile.ts
src/lib/campaignCaptionQuality.ts
src/lib/campaignLibrary.ts
src/lib/campaignReview.ts
src/lib/campaignVisualWorld.ts
src/lib/deferBrandImageTagging.ts
src/lib/exportCreativeDownloads.ts
src/lib/firstRunTourSteps.ts
src/lib/manualBrandCard.ts
src/lib/runCreativeExportJob.ts
src/lib/sanitizeTailwindOverrides.ts
src/lib/saveBrandCard.ts
src/lib/toggledFields.ts
src/lib/toggledLayoutRegistry.ts
src/lib/toggledLayoutSpec.ts
src/lib/toggledPreviewProps.ts
src/lib/toggledTemplateDemoContent.ts
src/lib/toggledTemplateDemoSlots.ts
src/lib/visualRecipeRegistry.ts
src/lib/websiteBrandCard.ts
src/lib/weeklyBrief.ts
src/pages/BrandDNA.tsx
src/pages/CampaignEditorRedirect.tsx
src/pages/CampaignLibraryDetail.tsx
src/pages/Campaigns.tsx
src/pages/CreativeEditor.tsx
src/pages/Home.tsx
src/pages/Onboarding.tsx
src/server/renderToggledDocument.tsx
src/server/toggled-ssr-entry.ts
src/styles/brandDnaPage.css
src/themes/editorialLuxury.ts
src/types/brandTheme.ts
src/types/campaignMemory.ts
src/types/theme.ts
supabase/functions/_shared/brand-asset-rules.ts
supabase/functions/_shared/brand-card.ts
supabase/functions/_shared/brand-layout-library.ts
supabase/functions/_shared/classify-image-tag.ts
supabase/functions/_shared/image-tag-resolution.ts
supabase/functions/_shared/palette-extractor.ts
supabase/functions/_shared/select-photos-for-campaign.ts
supabase/functions/_shared/toggled-deno-helpers.ts
supabase/functions/admin-api/index.ts
supabase/functions/classify-image-tag/index.ts
supabase/functions/export-creative-ai-png/index.ts
supabase/functions/generate-brand-theme/index.ts
supabase/functions/generate-campaign/index.ts
supabase/functions/generate-creative-ai/index.ts
supabase/functions/generate-image-lab/index.ts
```

## Bucket 1A: Quarantined Legacy Or Experimental Source

Retain these files for compatibility and future work, but do not include them in the canonical MVP checkpoint. They are absent from the verified frontend route closure.

```text
src/actions/campaignOpportunities.ts
src/components/ScheduleCreativeModal.tsx
src/components/ToggledThumb.tsx
src/components/admin/AdminCampaignConceptsTab.tsx
src/components/admin/AdminOnboardingTab.tsx
src/components/preview/FeedPreview.tsx
src/components/preview/LayoutFamilyPreview.tsx
src/components/templates/LayoutSpecPreviewFrame.tsx
src/hooks/useGenerateCustomPostFromIdea.ts
src/lib/brandIdentityResolver.ts
src/lib/brandLayoutLibrary.ts
src/lib/clientBrandIdentity.ts
src/pages/BrandLayoutLibraryProof.tsx
src/pages/BrandSavedLayoutProof.tsx
src/pages/FeedPreviewPage.tsx
src/pages/ThisWeek.tsx
src/styles/thisWeek.css
src/types/campaignOpportunity.ts
supabase/functions/generate-brand-pack/
supabase/functions/generate-work-photo-post/
supabase/functions/recommend-campaign-opportunities/
```

## Bucket 2: Verification And Test Support

These paths support local proof and regression checks. Keep them with the MVP source so the behavior remains verifiable.

```text
package.json
scripts/assert-brand-card-phase-a-migration.mjs
scripts/assert-brand-dna-real-photo-confirmation.mjs
scripts/assert-brand-identity-writers.mjs
scripts/assert-custom-post-brand-card-source.mjs
scripts/assert-onboarding-real-photo-confirmation.mjs
scripts/assert-render-export-brand-source.mjs
scripts/assert-weekly-brand-card-source.mjs
scripts/verify-brand-card-gate-a1.sql
src/lib/brandAssetPhotos.test.ts
src/lib/brandCard.test.ts
src/lib/clientBrandIdentity.test.ts
src/lib/toggledPreviewProps.test.ts
src/server/renderToggledDocument.test.tsx
supabase/functions/_shared/brand-card.test.ts
supabase/functions/_shared/select-photos-for-campaign.test.ts
```

The obsolete Home quick-photo guard remains available but is deliberately outside the core and experimental gates:

```text
scripts/assert-work-photo-brand-card-source.mjs  # npm run test:stale
```

## Bucket 3: Generated But Required SSR Artifacts

These are generated files, but current edge/client code imports them directly. Keep only if regenerated by `npm run build:toggled-ssr`.

```text
supabase/functions/_dist/toggled-export.css
supabase/functions/_dist/toggled-ssr.mjs
tailwind.toggled-ssr.config.ts
```

Current references:

- `supabase/functions/generate-campaign/index.ts`
- `supabase/functions/generate-creative-ai/index.ts`
- `supabase/functions/render-toggled-creative/index.ts`
- `supabase/functions/export-creative-ai-png/index.ts`
- `src/lib/renderToggledCreativeClient.ts`

## Bucket 4: Local Or Environment Noise

These paths should not be committed in their current form. They require explicit approval before any git untracking or cleanup action because the plan is conservative.

```text
.env
supabase/.temp/cli-latest
```

Notes:

- `.env` contents were intentionally not inspected.
- `supabase/.temp/` is already listed in `.gitignore`, but at least one temp file is tracked and modified.

## Bucket 5: Canonical MVP Schema Prerequisites

These migrations support the canonical Brand/weekly/review journey. They remain production-sensitive proposals: do not push or apply them without explicit approval, and do not commit the schema checkpoint until `npx supabase db push --dry-run` succeeds with an authenticated Supabase CLI.

```text
supabase/migrations/20260610210000_add_voice_sample_to_brand_settings.sql
supabase/migrations/20260610215000_add_quality_rating_to_campaigns.sql
supabase/migrations/20260610220000_add_context_to_campaigns.sql
supabase/migrations/20260613000000_insert_this_weeks_content_campaign.sql
supabase/migrations/20260615000000_add_campaign_definition_intent_metadata.sql
supabase/migrations/20260615003000_add_brand_business_memory.sql
supabase/migrations/20260615040000_add_campaign_memory_to_brand_settings.sql
supabase/migrations/20260615050000_add_creative_review_state.sql
supabase/migrations/20260617090000_add_weekly_pack_presets.sql
supabase/migrations/20260619090000_add_posted_review_status_to_creatives.sql
supabase/migrations/20260620000000_add_harmonize_images_enabled_to_brand_settings.sql
supabase/migrations/20260622090000_add_brand_card_phase_a.sql
```

## Bucket 5A: Separate Schema Tracks

These migrations are not prerequisites for the canonical weekly checkpoint. Keep them for later, separate commits and reviews.

```text
# Scheduling compatibility
supabase/migrations/20260610230000_make_scheduled_posts_brand_id_nullable.sql

# Radar/opportunities
supabase/migrations/20260615010000_create_campaign_opportunities.sql
supabase/migrations/20260615020000_add_opportunity_recommendation_metadata.sql
supabase/migrations/20260615030000_real_campaign_playbooks.sql

# Non-canonical recipe/layout and quick-photo work
supabase/migrations/20260615060000_phase8_purpose_built_playbook_layouts.sql
supabase/migrations/20260615061000_allow_quick_photo_campaign_type.sql
```

## Bucket 6: Proof And Status Documentation

Keep the small checkpoint/runbook documents with the cleanup pass. Retain the generated visual-proof archive locally, but review it separately instead of staging it with the canonical source checkpoint.

```text
STATUS.md
VISUAL_PROOF.md
docs/brand-card-phase-a-runbook.md
docs/mvp-cleanup-inventory.md
```

Separate proof archive:

```text
REFERENCE_LED_V3_VISUAL_REVIEW.md
REFERENCE_LED_VERTICAL_SLICE.md
STYLE_PIPELINE_DIAGNOSIS.md
docs/visual-proof/
```

## Approval-Gated Follow-Up Actions

- Remove `.env` from git tracking while preserving the local file.
- Remove tracked `supabase/.temp/*` entries from git tracking while preserving local Supabase CLI state.
- Decide whether the unchanged `1.0/brand-spark-ai-51/src/components/DownloadButton.tsx` legacy path should be archived or removed.
- Decide whether proof screenshots in `docs/visual-proof/` should be committed or moved to an external evidence archive.
- Authenticate the Supabase CLI, then run `npx supabase db push --dry-run` before staging or committing the canonical schema group.
- Review Radar, scheduling, playbook-layout, and quick-photo migrations independently from the weekly MVP checkpoint.

## Exact MVP Checkpoint Commit Order

Do not begin this sequence until the canonical Bucket 5 migrations pass the authenticated Supabase dry-run. Keep every commit local until the complete sequence passes `npm run verify:mvp` again.

1. `chore(schema): add canonical weekly and BrandCard prerequisites`
   - Stage only Bucket 5 migrations.
   - Exclude every Bucket 5A migration.
2. `feat(brand): checkpoint BrandCard and Toggled renderer`
   - Stage canonical BrandCard parsing/presets/save helpers, work-photo rules, Toggled fields/layout/theme/template source, SSR entry source, `tailwind.toggled-ssr.config.ts`, and the freshly rebuilt `_dist` artifacts.
3. `feat(backend): checkpoint canonical weekly generation and export`
   - Stage `generate-campaign`, `generate-creative-ai`, `generate-brand-dna`, `render-toggled-creative`, `export-creative-ai-png`, and their required `_shared` helpers.
   - Include `_shared/brand-layout-library.ts` because `generate-campaign` still imports that compatibility helper; do not stage its proof pages or generator functions.
4. `feat(frontend): checkpoint weekly review and Campaigns journey`
   - Stage Home, Brand/Onboarding, Campaigns, Campaign Library detail, Campaign Review, Creative Editor, canonical navigation/access components, export/download helpers, and `src/App.tsx`.
   - Confirm the compatibility redirects remain for Content Lab, ThisWeek, and create-content.
5. `test(mvp): add isolated verification gates`
   - Stage `package.json`, core tests/guards, and this inventory.
   - Keep `test:live`, `test:proof`, `test:experimental`, and `test:stale` source available, but only core verification is a checkpoint gate.

Never stage in this sequence:

```text
.env
supabase/.temp/cli-latest
tsconfig.app.tsbuildinfo
tsconfig.node.tsbuildinfo
REFERENCE_LED_V3_VISUAL_REVIEW.md
REFERENCE_LED_VERTICAL_SLICE.md
STYLE_PIPELINE_DIAGNOSIS.md
docs/visual-proof/
Bucket 1A prototype source
Bucket 5A migrations
```

## Verification Run

Passed on 2026-07-13:

```text
npm run verify:mvp
npm run test:development
npm run test:experimental
```

Notes:

- The first sandboxed `tsx` runs failed because Node could not listen on local IPC pipes under `/var/folders/.../tsx-501/*.pipe`.
- The same `tsx` tests passed when rerun with local IPC permission.
- `npm run verify:mvp` passed typecheck, production build, core BrandCard/weekly/render/export guards, and phase 4/5 sync tests.
- `npm run test:development` and `npm run test:experimental` passed.
- `test:custom-post-brand-source` now matches `validWorkspaceBrandCard` and passes in the experimental group.
- `test:work-photo-brand-source` is intentionally classified as stale because it still expects the removed Home quick-photo preflight.
- The authenticated live edge-function smoke remains separate as `npm run test:live`; proof generators remain separate as `npm run test:proof`.
- `npm run build` also reported the existing Vite large-chunk warning.
- The migration dry-run did not run: the Supabase CLI reported that `SUPABASE_ACCESS_TOKEN` is not configured.
