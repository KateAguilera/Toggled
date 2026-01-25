# Phase 1: Clean Image Generation - Usage Examples

This document shows how to use the new Phase 1 utilities for generating clean background images without text, logos, or layout elements.

## Overview

Phase 1 introduces three new functions:

1. **`generateVisualStyleSummary()`** - Creates a reusable visual style summary from brand settings
2. **`buildCleanImagePrompt()`** - Builds prompts for clean background/illustration generation
3. **`generateMultipleVariants()`** - Generates multiple image variants for user selection

## Example 1: Basic Clean Image Generation

```typescript
import { 
  generateVisualStyleSummary, 
  buildCleanImagePrompt,
  transformPromptToScene 
} from '../_shared/brand-style-utils.ts';
import { generateWithFlux } from '../_shared/flux-image-utils.ts';

// Step 1: Generate visual style summary (can be cached per workspace)
const visualStyle = await generateVisualStyleSummary(
  brandSettings,
  brandSettings.example_images, // optional
  openaiApiKey
);

// Example output:
// {
//   colorPalette: ['#7C3AED', '#3B82F6', '#F97316'],
//   styleKeywords: ['minimalist', 'bold', 'geometric'],
//   compositionStyle: 'Minimal composition with lots of negative space and single focal point',
//   mood: 'Professional and energetic',
//   detailLevel: 'Flat design with minimal detail',
//   summary: 'Color palette: #7C3AED, #3B82F6, #F97316. Visual style: minimalist, bold, geometric. ...'
// }

// Step 2: Transform user prompt to scene description
const userPrompt = "Summer sale announcement for our new product line";
const sceneDescription = await transformPromptToScene(userPrompt, openaiApiKey);
// Result: "Sunny beach scene with palm trees, ocean waves, and bright summer colors"

// Step 3: Build clean image prompt
const cleanPrompt = buildCleanImagePrompt({
  sceneDescription,
  visualStyleSummary: visualStyle,
  aspectRatio: '1:1',
  emphasizeColors: true
});

// Step 4: Generate clean background image (NO text, NO logos)
const imageUrl = await generateWithFlux({
  prompt: cleanPrompt,
  width: 1080,
  height: 1080
}, replicateApiToken);

// Result: A clean beach illustration using brand colors, with NO text or logos
// Text and logos will be added later by the frontend editor
```

## Example 2: Multi-Variant Generation

```typescript
import { generateMultipleVariants, uploadVariantsToStorage } from '../_shared/flux-image-utils.ts';

// Generate 3 variants of the same scene
const variants = await generateMultipleVariants({
  prompt: cleanPrompt,
  numVariants: 3,
  width: 1080,
  height: 1080,
  seedVariation: true,      // Use different seeds for variety
  promptVariation: false    // Keep prompt the same
}, replicateApiToken);

// Result: Array of 3 different images
// [
//   { imageUrl: 'https://...', variantIndex: 0, seed: 123456, promptUsed: '...' },
//   { imageUrl: 'https://...', variantIndex: 1, seed: 789012, promptUsed: '...' },
//   { imageUrl: 'https://...', variantIndex: 2, seed: 345678, promptUsed: '...' }
// ]

// Upload all variants to storage
const uploadedVariants = await uploadVariantsToStorage(
  variants,
  supabaseClient,
  'generated-content',
  workspaceId,
  'summer-sale'
);

// Return to frontend for user selection
return {
  success: true,
  variants: uploadedVariants.map(v => ({
    url: v.url,
    variantIndex: v.variantIndex
  }))
};
```

## Example 3: Caching Visual Style Summary

```typescript
// Check if we have a cached visual style summary
let visualStyle = cachedVisualStyles.get(workspaceId);

if (!visualStyle) {
  // Generate new summary
  visualStyle = await generateVisualStyleSummary(
    brandSettings,
    brandSettings.example_images,
    openaiApiKey
  );
  
  // Cache it (in memory or database)
  cachedVisualStyles.set(workspaceId, visualStyle);
  
  // Optionally save to database for persistence
  await supabase
    .from('brand_settings')
    .update({ 
      cached_visual_style_summary: visualStyle.summary,
      visual_style_updated_at: new Date().toISOString()
    })
    .eq('workspace_id', workspaceId);
}

// Use cached summary for all subsequent generations
const cleanPrompt = buildCleanImagePrompt({
  sceneDescription: 'Product showcase with geometric shapes',
  visualStyleSummary: visualStyle
});
```

## Key Differences from Old Approach

### Old Approach (Legacy)
```typescript
// ❌ Old way - tries to generate complete designed post with text
const oldPrompt = buildFluxPrompt({
  brandStyleDescription: 'Brand: Acme Inc. Colors: purple, blue...',
  sceneDescription: 'Summer sale announcement',
  headline: 'SUMMER SALE',           // ❌ Text in image
  body: '50% off everything',        // ❌ Text in image
  cta: 'Shop Now',                   // ❌ Text in image
  layoutInstructions: 'Put headline at top...',
  isImg2Img: true
});

// Result: Messy image with garbled text, busy composition, logos in artwork
```

### New Approach (Phase 1)
```typescript
// ✅ New way - generates clean background only
const visualStyle = await generateVisualStyleSummary(brandSettings);
const sceneDescription = await transformPromptToScene('Summer sale announcement');

const newPrompt = buildCleanImagePrompt({
  sceneDescription,                  // Just the visual scene
  visualStyleSummary: visualStyle    // Style only, no content
  // NO headline, NO body, NO cta, NO layout instructions
});

// Result: Clean beach illustration with brand colors, ready for text overlay
// Text added separately by frontend: headline, body, CTA, logo
```

## Integration with Existing Code

The new functions are **additive** - they don't break existing code. You can:

1. **Keep old functions working** - All existing `buildFluxPrompt()`, `buildBrandStyleDescription()`, etc. still work
2. **Gradually migrate** - Use new functions in new endpoints first
3. **A/B test** - Compare old vs new approach with feature flags
4. **Fallback support** - If new approach fails, fall back to old approach

## Next Steps (Phase 2)

Phase 2 will:
- Refactor `generate-image-lab/index.ts` to use these new utilities
- Add feature flag to switch between old and new approach
- Test with real brand settings
- Compare image quality

## Performance Notes

- **Visual style summary generation**: ~2-3 seconds (with reference image analysis)
- **Scene transformation**: ~1 second (if using GPT)
- **Multi-variant generation**: 3 variants in parallel = ~30-40 seconds total
- **Caching**: Visual style summary can be cached per workspace, regenerated only when brand settings change

## Cost Optimization

- Cache visual style summaries to avoid repeated GPT-4o-mini calls
- Use simple heuristics for scene transformation instead of GPT (faster, free)
- Generate 2-3 variants instead of 4 to reduce Replicate API costs
- Reuse clean backgrounds across multiple posts (just change text overlay)




