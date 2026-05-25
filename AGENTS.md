# Toggled — Agent & Developer Reference

This file is the single source of truth for anyone (human or AI) working on this codebase.
Read it before making any changes.

For coding standards, see `.cursor/rules/` — especially `general.mdc`, `safety.mdc`, and `supabase-migrations.mdc`.

---

## What is Toggled?

Toggled is a **social media content creation platform** for small businesses and marketers.
Users connect their brand (logo, colours, voice, target audience) and the platform generates
on-brand social media posts, campaign creatives, captions, and scheduled content across
Instagram, LinkedIn, and Facebook.

Key capabilities:
- Brand DNA setup (scrape website, extract brand identity)
- AI-generated social media posts and captions
- Creative editor (drag-and-drop canvas for branded images)
- Campaign management and scheduling
- OAuth integrations with Instagram, LinkedIn, Facebook
- Content Lab (bulk AI content generation)
- **Toggled feed layouts** in the Creative Editor (`ai_html` shells with `data-toggled-layout` / `[data-field]`; see [`docs/toggled-ai-html.md`](docs/toggled-ai-html.md))

---

## Tech Stack

| Layer | Technology | Version |
|-------|------------|--------|
| Frontend | React | 18.3.1 |
| Language | TypeScript | 5.8.3 |
| Build tool | Vite | 5.4.19 |
| UI components | shadcn/ui + Tailwind CSS | latest |
| Backend | Supabase (Auth, PostgreSQL, Storage, Edge Functions) | latest |
| AI / LLM | Anthropic Claude (text: `claude-sonnet-4-5-20250929`), OpenAI (image: `gpt-image-1-mini`) | — |
| Deployment | GitHub Actions → Supabase | — |

---

## Supabase Project

- **Project ref:** `wqnjrsipcxuzpbdrvelt`
- **Dashboard:** https://supabase.com/dashboard/project/wqnjrsipcxuzpbdrvelt
- **Migrations location:** `supabase/migrations/`
- **Edge functions location:** `supabase/functions/`
- **CI/CD:** GitHub Actions auto-deploys migrations on every push to `main`

### How to deploy manually:
```bash
# Deploy a specific edge function
npx supabase functions deploy <function-name> --no-verify-jwt

# Test a migration without running it
npx supabase db push --dry-run

# Push a migration to production (CI does this automatically)
npx supabase db push

# Set a secret (API key, etc.) for edge functions
npx supabase secrets set KEY_NAME=value
```

---

## Multi-Tenancy Architecture

Every user belongs to a **workspace**. All data is scoped to that workspace:

- Every data table has a `workspace_id` UUID foreign key referencing `workspaces.id`
- Row Level Security (RLS) policies on every table enforce workspace isolation
- The owning user is stored as `workspaces.owner_id` — **NOT** `workspaces.user_id` (renamed)
- The `workspace_members` table **does not exist** — only single-owner workspaces are supported

**The golden rule:** Every database query must filter by `workspace_id`.

---

## Database Schema Overview

### Core tables

| Table | Purpose |
|-------|---------|
| `workspaces` | One per user. `owner_id` = the user. Central FK for all data. |
| `brand_settings` | Brand name, colours, fonts, logo URL, industry, tone of voice |
| `brand_assets` | Uploaded brand assets (logos, images) linked to a workspace |
| `brand_voice` | AI-generated brand voice profile (audience, style, keywords) |
| `brand_dna` | Scraped website content used to generate brand identity |

### Content tables

| Table | Purpose |
|-------|---------|
| `generated_content` | AI-generated social media posts and captions |
| `campaigns` | Groups of related content with campaign metadata |
| `creatives` | Individual designed creatives (images, cards) within campaigns |
| `segmented_creatives` | Platform-specific variants of a creative |
| `platform_variants` | Per-platform sizing/formatting variants |
| `scheduled_posts` | Posts queued for publishing with datetime and platform |
| `ideas` | Saved content ideas / inspiration |

### Integration tables

| Table | Purpose |
|-------|---------|
| `user_integrations` | OAuth tokens for Instagram, LinkedIn, Facebook |

### Storage buckets

| Bucket | Purpose |
|--------|--------|
| `brand-assets` | User-uploaded brand logos and images |
| `generated-content` | AI-generated images |
| `creative-assets` | Assets used in the creative canvas editor |

---

## Edge Function Inventory

All edge functions live in `supabase/functions/`. Deploy each one separately.

**Toggled SSR:** run `npm run build:toggled-ssr` before deploying functions that import `supabase/functions/_dist/toggled-ssr.mjs` (`generate-creative-ai`, `generate-campaign`, `export-creative-ai-png`, `render-toggled-creative`).

| Function | Description |
|----------|-------------|
| `create-workspace-with-scrape` | Creates a new workspace and kicks off website scraping for brand DNA |
| `generate-brand-dna` | Scrapes a user's website URL and extracts brand identity (colours, voice, audience) |
| `update-brand-settings` | Updates brand settings for a workspace |
| `generate-content` | Generates social media post text using the brand voice |
| `generate-content-lab` | Bulk content generation for multiple platforms/formats |
| `generate-campaign` | Creates a full campaign with multiple post ideas from a brief |
| `generate-brand-post` | Generates a single branded social media post |
| `generate-creative-ai` | Builds controlled V1 or Toggled AI HTML for a creative (Toggled uses React SSR bundle in `_dist`) |
| `render-toggled-creative` | Returns full HTML for a Toggled creative (DB row or preview payload); used by editor iframe + cache refresh |
| `generate-post-suggestions` | Suggests post ideas based on brand and recent content |
| `suggest-campaigns` | Suggests campaign concepts based on brand DNA and goals |
| `generate-creative` | Generates a designed creative image for a campaign |
| `generate-image-lab` | Generates images in the Image Lab tool |
| `regenerate-creative-background` | Regenerates just the background of an existing creative |
| `segment-creative` | Splits a creative into platform-specific segments |
| `resize-creative` | Resizes a creative for different platform dimensions |
| `rewrite-creative-text` | AI-rewrites the text layer of a creative |
| `generate-cta-options` | Generates call-to-action text variants |
| `generate-header-alternatives` | Generates alternative headline copy |
| `generate-description-alternatives` | Generates alternative description/body copy |
| `enhance-text` | Enhances and improves existing copy |
| `enhance-video` | Enhances video content metadata or captions |
| `render-template` | Renders a creative template with brand data applied |
| `process-scheduled-posts` | Cron-triggered function that publishes scheduled posts |
| `instagram-oauth-callback` | Handles Instagram OAuth flow and stores tokens |
| `linkedin-oauth-callback` | Handles LinkedIn OAuth flow and stores tokens |
| `facebook-oauth-callback` | Handles Facebook OAuth flow and stores tokens |
| `linkedin-analytics` | Fetches LinkedIn post analytics for a workspace |

---

## Security Review Status

A full security review was completed in **February 2026**.

### Completed ✅
- **12 migration fixes applied** (migrations `20260219000001` through `20260219000012`)
  - Fixed `workspaces.owner_id` rename (was `user_id`)
  - Fixed RLS policies on `generated_creatives`, storage buckets
  - Fixed missing FK triggers and indexes
  - Added `WITH CHECK` clauses to all UPDATE policies
  - Fixed `scheduled_posts` status constraint
  - Fixed `ideas` table update policy
  - Fixed legacy policies from early migrations
- **Code-level fixes applied:**
  - Replaced `catch (error: any)` with `catch (error: unknown)` in key files
  - Added auth validation to critical edge functions

---

## Outstanding Issues (From REVIEW-OUTSTANDING.md)

These issues were identified but NOT yet fixed. Address them before adding new features.

### 🔴 High Priority — Security

**1. XSS via `dangerouslySetInnerHTML`**
- Files: `SVGTemplateRenderer.tsx`, `PublicCampaignRenderer.tsx`
- Risk: SVG/HTML injected without sanitisation — enables XSS attacks
- Fix: Install `dompurify`, sanitise all HTML/SVG before injection

**2. SSRF in Edge Functions**
- Files: `generate-brand-dna/index.ts`, workspace scraping functions
- Risk: User-provided URLs fetched without validation — can probe internal networks
- Fix: Reject private IP ranges, whitelist http/https only, add timeouts and size limits

**3. `workspace_members` Table**
- Risk: Some RLS policies may reference this non-existent table, causing them to silently fail open
- Fix: Audit all policies, ensure none reference `workspace_members`

### 🟡 Medium Priority

**4. No Rate Limiting on AI Generation**
- Risk: Unlimited OpenAI API calls — cost exposure if account is compromised or abused
- Fix: Add per-workspace rate limiting via a counter table or Supabase

**5. ~40 Remaining `catch (error: any)` instances**
- Files: `CreativeEditor.tsx` (13 instances), various page components
- Fix: `catch (error: unknown)` + `instanceof Error` guard pattern

**6. ~100 Remaining `console.log` statements**
- Files: `ContentLab.tsx` (56), `CreativeEditor.tsx` (28)
- Fix: Dedicated logging utility or removal

### 🔵 Low Priority

**7. TypeScript strict mode disabled**
- `tsconfig.json` has `strict: false`
- Enabling would catch null/undefined issues at compile time

**8. Missing error boundaries**
- Only one error boundary at app root
- `CreativeEditor` and `ContentLab` need their own error boundaries

**9. No tests**
- Zero test files in the entire codebase
- At minimum, edge functions should have integration tests

**10. Storage bucket RLS**
- `generated-content` bucket policies may be too permissive
- Audit and tighten storage RLS

---

## Common Mistakes (Read Every Time)

1. `CREATE POLICY IF NOT EXISTS` is NOT valid PostgreSQL SQL — will fail silently or error
2. The `workspace_members` table does not exist — do not reference it
3. `workspaces.user_id` was renamed to `workspaces.owner_id` — always use `owner_id`
4. Do not create new git branches without being asked — work on `main` only
5. Do not use `.single()` on queries that might return 0 rows — use `.maybeSingle()`
6. All AI API calls must go through edge functions — never call Anthropic or OpenAI from frontend code
7. Migrations push to live production database automatically on merge to `main` — be careful

---

## Coding Standards

See `.cursor/rules/` for full details:
- `general.mdc` — tech stack, security rules, error handling, workspace scoping
- `safety.mdc` — verification steps, what requires explicit permission, deployment checklist
- `supabase-migrations.mdc` — SQL syntax rules, migration patterns, process
