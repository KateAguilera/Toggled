# AI Text + Image Generation Implementation

## Overview

This implementation adds template-specific AI generation for both text and images, starting with the `airdrop_notification` template. The system follows a strict separation of concerns: **AI writes to the database, templates only read from the database, SVGs contain no AI logic**.

## Architecture

```
User clicks AI button
    ↓
CreativeEditor Page
    ↓
POST { creativeId, industry } → Edge Function
    ↓
Edge Function:
  1. Fetch creative from database
  2. Load template rules (copyRules/imageRules)
  3. Read brand settings (tone_of_voice, image_style)
  4. Fall back to industry profile if needed
  5. Generate content with OpenAI/Replicate
  6. Validate & enforce rules
  7. Save results to database
    ↓
Return updated creative
    ↓
CreativeEditor refreshes → SVG re-renders
```

## Implementation Summary

### 1. Template Metadata - AI Rules ✅

**Files Modified:**
- `src/config/svgTemplates.ts`
- `src/config/templateRules.json` (new)
- `supabase/functions/_shared/templateRules.json` (new)

**Changes:**
- Added `copyRules` and `imageRules` to `SVGTemplate` interface
- Added rules to `airdrop_notification` template:
  ```typescript
  copyRules: {
    header_text: { exactWords: 3 },
    description_text: { maxChars: 60 },
    cta_text: { maxWords: 2 },
  },
  imageRules: {
    style: "AirDrop-style reveal, clean, modern, premium",
    subject: "beauty result relevant to the industry",
    avoid: ["text", "logos", "watermarks"]
  }
  ```
- Created shared JSON files for single source of truth between frontend and backend

### 2. Industry Profiles ✅

**Files Modified:**
- `src/types/campaign.ts`
- `src/config/industryConfigs.ts`
- `supabase/functions/_shared/industryConfigs.json` (new)

**Changes:**
- Extended `IndustryConfig` type with `aiProfile` field
- Added AI profiles to `hair_salon`, `nail_tech`, `spa` industries
- Created `general` industry as fallback
- Each profile includes:
  - `toneOfVoice`: Brand voice keywords
  - `keywords`: Words to emphasize
  - `avoidWords`: Words to avoid
  - `imageSubjects`: Subject matter for images
  - `imageStyle`: Visual style description

### 3. Validation Helpers ✅

**Files Created:**
- `supabase/functions/_shared/copy-validation-utils.ts`
- `supabase/functions/_shared/template-rules-loader.ts`

**Features:**
- `enforceRules()`: Validates generated text against template rules
- `enforceExactWords()`: Ensures exact word count, retries once if too few words
- `enforceMaxWords()`: Truncates at word boundary
- `truncateChars()`: Truncates at character limit
- `getTemplateRules()`: Loads rules from JSON file

### 4. AI Text Generation ✅

**Files Modified:**
- `supabase/functions/enhance-text/index.ts`

**Features:**
- **Dual Mode Support:**
  - Legacy mode: Simple text enhancement (existing behavior)
  - New mode: Template-aware generation (when `creativeId` provided)
- **Template-Aware Generation:**
  1. Fetches creative, campaign, and brand settings
  2. Loads template `copyRules`
  3. Builds prompt with brand tone + industry profile
  4. Generates JSON response with all text fields
  5. Enforces rules with retry capability
  6. Saves to database
- **Fallback Chain:** `brand_settings.tone_of_voice` → `industry.aiProfile.toneOfVoice` → `general.aiProfile.toneOfVoice`

### 5. AI Image Generation ✅

**Files Created:**
- `supabase/functions/regenerate-creative-background/index.ts`

**Features:**
- Fetches creative, campaign, and brand settings
- Loads template `imageRules`
- Builds prompt using:
  - Template style and subject
  - Brand image_style (if available)
  - Industry profile imageStyle (fallback)
- Generates image with Replicate Flux:
  - Model: `black-forest-labs/flux-1.1-pro`
  - Aspect ratio: 4:5
  - Output: High-quality JPG
- Uploads to Supabase storage
- Saves URL to `creative.background_image_url`
- **Crop-Safe Prompts:** Uses "crop-safe, subject centered" instead of hardcoded dimensions

### 6. Frontend Integration ✅

**Files Modified:**
- `src/pages/CreativeEditor.tsx`

**Changes:**
- Added state variables:
  ```typescript
  const [generatingText, setGeneratingText] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  ```
- Added handler functions:
  - `handleAIRewriteText()`: Calls `enhance-text` with `creativeId` and `industry`
  - `handleAIGenerateImage()`: Calls `regenerate-creative-background` with `creativeId` and `industry`
- Added UI buttons in Creative Settings panel:
  - "Rewrite text with AI" button (with Sparkles icon)
  - "Generate image with AI" button (with Wand2 icon)
  - Both show loading state during generation
  - Only visible for SVG templates

## Key Design Decisions

### 1. Single Source of Truth for Template Rules
- **Approach:** Shared JSON files (`templateRules.json`) in both `src/config/` and `supabase/functions/_shared/`
- **Rationale:** Prevents drift between frontend and backend
- **Alternative:** Hardcoded in both places with TODO comments (fallback if JSON imports don't work)

### 2. ExactWords Retry Logic
- **Behavior:** If AI generates too few words, retry once with stricter instruction
- **Rationale:** Avoids padding with filler words, maintains quality
- **Fallback:** Use as-is if retry also fails

### 3. Crop-Safe Image Prompts
- **Approach:** Prompt includes "crop-safe, subject centered" instead of specific dimensions
- **Rationale:** SVG `clipPath` handles cropping, AI focuses on composition
- **Benefit:** More flexible, works across different template sizes

### 4. Industry Fallback Chain
- **Order:** Brand settings → Industry profile → General profile
- **Rationale:** Respects user customization, provides sensible defaults
- **Implementation:** Consistent across both text and image generation

## Testing Checklist

### Template Rules
- [x] AirDrop template has `copyRules` defined
- [x] AirDrop template has `imageRules` defined
- [x] Rules include `cta_text: { maxWords: 2 }`

### Industry Profiles
- [x] Three industries have AI profiles (hair_salon, nail_tech, spa)
- [x] General industry profile exists as fallback
- [x] Each profile has all required fields

### AI Text Generation
- [ ] AI text generation respects `exactWords` rule (exactly 3 words for header)
- [ ] AI text generation respects `maxChars` rule (60 chars for description)
- [ ] AI text generation respects `maxWords` rule (2 words for CTA)
- [ ] AI text generation retries once if `exactWords` generates too few words
- [ ] AI text uses `brand_settings.tone_of_voice` if available
- [ ] AI text falls back to industry `aiProfile.toneOfVoice`, then general

### AI Image Generation
- [ ] AI image generation uses template `imageRules`
- [ ] AI image prompts specify "crop-safe, subject centered"
- [ ] AI image generation uses `brand_settings.image_style` if available
- [ ] AI image generation falls back to industry `aiProfile.imageStyle`, then general
- [ ] Generated images upload to Supabase storage successfully
- [ ] Image URLs save to `creative.background_image_url`

### Frontend Integration
- [x] "Rewrite text with AI" button appears in CreativeEditor for SVG templates
- [x] "Generate image with AI" button appears in CreativeEditor for SVG templates
- [x] Buttons show loading state during generation
- [x] Buttons are disabled during generation
- [ ] SVG preview updates automatically after AI generation
- [ ] Toast notifications show success/error messages

### Legacy Compatibility
- [x] Other templates (monthly_reset, valentines) are unaffected
- [x] Legacy enhance-text mode still works (without `creativeId`)
- [x] SVG templates without AI rules don't show AI buttons

## Usage Instructions

### For Users

1. **Create an AirDrop Reveal Campaign:**
   - Go to Campaigns → Create Campaign
   - Select "AirDrop Reveal" preset
   - Choose your industry (hair_salon, nail_tech, or spa)

2. **Generate AI Content:**
   - Open the creative in the editor
   - Scroll to "AI Generation" section
   - Click "Rewrite text with AI" to generate headline, description, and CTA
   - Click "Generate image with AI" to create a custom image (takes 30-60 seconds)

3. **Customize:**
   - Edit generated text manually if needed
   - Upload your own image to replace AI-generated one
   - Adjust colors using the Theme Color picker

### For Developers

1. **Add AI Rules to a New Template:**
   ```typescript
   // In src/config/svgTemplates.ts
   'my_template': {
     // ... existing config
     copyRules: {
       header_text: { exactWords: 5 },
       description_text: { maxChars: 80 },
     },
     imageRules: {
       style: "modern, clean, professional",
       subject: "relevant subject for the industry",
       avoid: ["text", "logos"]
     },
   }
   ```

2. **Update JSON Files:**
   - Add rules to `src/config/templateRules.json`
   - Copy to `supabase/functions/_shared/templateRules.json`

3. **Deploy:**
   ```bash
   ./deploy-functions.sh
   ```

## Files Changed

### Frontend
- `src/config/svgTemplates.ts` - Added AI rule interfaces and rules to airdrop_notification
- `src/types/campaign.ts` - Extended IndustryConfig with aiProfile
- `src/config/industryConfigs.ts` - Added AI profiles to industries
- `src/config/templateRules.json` - Created shared template rules (NEW)
- `src/pages/CreativeEditor.tsx` - Added AI generation buttons and handlers

### Backend
- `supabase/functions/enhance-text/index.ts` - Extended for template-aware generation
- `supabase/functions/regenerate-creative-background/index.ts` - Created from scratch
- `supabase/functions/_shared/copy-validation-utils.ts` - Created validation helpers (NEW)
- `supabase/functions/_shared/template-rules-loader.ts` - Created rules loader (NEW)
- `supabase/functions/_shared/templateRules.json` - Created shared rules (NEW)
- `supabase/functions/_shared/industryConfigs.json` - Created industry profiles (NEW)

## Next Steps

### Immediate Testing
1. Create an AirDrop Reveal campaign in the UI
2. Test "Rewrite text with AI" button
3. Verify text meets rules (3 words for header, 60 chars for description, 2 words for CTA)
4. Test "Generate image with AI" button
5. Verify image generation and upload
6. Test with different industries (hair_salon, nail_tech, spa)

### Future Enhancements
1. Add AI rules to other SVG templates (valentines, monthly_reset, etc.)
2. Add more industries with custom AI profiles
3. Add user-configurable AI rules in the UI
4. Add image style presets (before/after, close-up, full shot, etc.)
5. Add text tone presets (playful, professional, urgent, etc.)
6. Add batch generation (generate for all creatives in a campaign)
7. Add A/B testing for AI-generated variants

## Constraints Followed

✅ SVG templates and renderer logic remain unchanged  
✅ Legacy templates (valentines, monthly_reset) are not touched  
✅ AI writes to database only  
✅ Templates only read from database  
✅ SVGs contain no AI logic or awareness  
✅ Incremental rollout starting with AirDrop template only  

## Deployment Status

✅ Edge functions deployed successfully  
✅ Frontend changes committed  
✅ Template rules configured  
✅ Industry profiles configured  

**Ready for testing!**

