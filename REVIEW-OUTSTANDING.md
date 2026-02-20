# Toggled — Outstanding Issues

These were flagged during the initial 5-cycle review but not fixed.

## High Priority

### 1. XSS via `dangerouslySetInnerHTML`
- **Files:** `SVGTemplateRenderer.tsx`, `PublicCampaignRenderer.tsx`
- **Risk:** SVG/HTML injected without sanitisation
- **Fix:** Install `dompurify`, sanitise all HTML before injection

### 2. SSRF in Edge Functions
- **Files:** `generate-brand-dna/index.ts`, workspace scraping functions
- **Risk:** User-provided URLs fetched without validation — can probe internal networks
- **Fix:** Reject private IP ranges, whitelist http/https only, add timeouts + size limits

### 3. Missing `workspace_members` Table
- **Impact:** Multiple RLS policies reference this table but no migration creates it
- **Risk:** Policies may silently fail open
- **Fix:** Verify table exists, create migration if needed

## Medium Priority

### 4. No Rate Limiting on AI Generation
- **Files:** Edge functions for content generation
- **Risk:** Unlimited OpenAI API calls, cost exposure
- **Fix:** Add rate limiting via Supabase or counter table

### 5. ~40 Remaining `catch (error: any)`
- **Primarily in:** `CreativeEditor.tsx` (13 instances), various page components
- **Fix:** Same pattern — `catch (error: unknown)` + `instanceof Error` guard

### 6. ~100 Remaining `console.log`
- **Primarily in:** `ContentLab.tsx` (56), `CreativeEditor.tsx` (28)
- **Fix:** Dedicated logging utility or removal

## Low Priority

### 7. TypeScript Strict Mode Disabled
- `tsconfig.json` has `strict: false`
- Enabling would catch null/undefined issues at compile time

### 8. Missing Error Boundaries
- Only one at app root
- `CreativeEditor` and `ContentLab` need their own

### 9. No Tests, No CI/CD
- Zero test files in entire codebase
- No GitHub Actions pipeline

### 10. Storage Bucket RLS
- `generated-content` bucket policies may be too permissive
ENDOFILE
echo DONE
