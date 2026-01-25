# Phase 1: Quick Reference Guide

## TL;DR - What Changed?

**New approach:** Generate clean backgrounds WITHOUT text/logos. Add text/logos separately in frontend.

**Why?** Eliminates text artifacts, logos in artwork, and messy compositions.

---

## New Functions Available

### 1. Generate Visual Style Summary
```typescript
import { generateVisualStyleSummary } from '../_shared/brand-style-utils.ts';

const visualStyle = await generateVisualStyleSummary(
  brandSettings,
  brandSettings.example_images,  // optional
  openaiApiKey                    // required if analyzing images
);
```

**Returns:** Style summary object with colors, keywords, composition style, mood

**Cache this!** Reuse across multiple generations per workspace.

---

### 2. Build Clean Image Prompt
```typescript
import { buildCleanImagePrompt } from '../_shared/brand-style-utils.ts';

const prompt = buildCleanImagePrompt({
  sceneDescription: 'Sunny beach with palm trees',
  visualStyleSummary: visualStyle,
  aspectRatio: '1:1',
  emphasizeColors: true
});
```

**Returns:** Prompt string optimized for clean background generation

**No text/logos in prompt!** That's the whole point.

---

### 3. Transform Marketing Prompt to Scene
```typescript
import { transformPromptToScene } from '../_shared/brand-style-utils.ts';

const scene = await transformPromptToScene(
  'Summer sale announcement',
  openaiApiKey  // optional, uses heuristics if not provided
);
// Returns: "Sunny beach scene with palm trees and ocean waves"
```

**Use this:** Convert user's marketing prompt to visual scene description.

---

### 4. Generate Multiple Variants
```typescript
import { generateMultipleVariants } from '../_shared/flux-image-utils.ts';

const variants = await generateMultipleVariants({
  prompt: cleanPrompt,
  numVariants: 3,
  seedVariation: true
}, replicateApiToken);

// Returns: [
//   { imageUrl: '...', variantIndex: 0, seed: 123456 },
//   { imageUrl: '...', variantIndex: 1, seed: 789012 },
//   { imageUrl: '...', variantIndex: 2, seed: 345678 }
// ]
```

**Use this:** Give users choice, increase success rate.

---

### 5. Upload Variants to Storage
```typescript
import { uploadVariantsToStorage } from '../_shared/flux-image-utils.ts';

const urls = await uploadVariantsToStorage(
  variants,
  supabaseClient,
  'generated-content',
  workspaceId
);
```

**Use this:** Batch upload all variants to Supabase Storage.

---

## Complete Example

```typescript
// 1. Generate or load cached visual style
const visualStyle = await generateVisualStyleSummary(
  brandSettings,
  brandSettings.example_images,
  openaiApiKey
);

// 2. Transform user prompt to scene
const scene = await transformPromptToScene(
  userPrompt,
  openaiApiKey
);

// 3. Build clean prompt
const cleanPrompt = buildCleanImagePrompt({
  sceneDescription: scene,
  visualStyleSummary: visualStyle
});

// 4. Generate variants
const variants = await generateMultipleVariants({
  prompt: cleanPrompt,
  numVariants: 3,
  seedVariation: true
}, replicateApiToken);

// 5. Upload to storage
const urls = await uploadVariantsToStorage(
  variants,
  supabaseClient,
  'generated-content',
  workspaceId
);

// 6. Return to frontend
return {
  success: true,
  variants: urls.map(v => ({ url: v.url, index: v.variantIndex }))
};
```

---

## Key Principles

1. **NO TEXT in image prompts** - Text added by frontend
2. **NO LOGOS in image prompts** - Logos added by frontend
3. **Simple scenes** - One focal point, lots of negative space
4. **Strict colors** - Use ONLY brand colors
5. **Multiple variants** - Give users choice

---

## What NOT to Do

❌ **Don't include text in prompts:**
```typescript
// BAD
buildFluxPrompt({
  headline: 'SUMMER SALE',  // ❌ Don't do this
  body: '50% off',          // ❌ Don't do this
  cta: 'Shop Now'           // ❌ Don't do this
});
```

✅ **Do generate clean backgrounds:**
```typescript
// GOOD
buildCleanImagePrompt({
  sceneDescription: 'Sunny beach scene',  // ✅ Just the visual
  visualStyleSummary: visualStyle         // ✅ Just the style
});
```

---

## Performance Tips

1. **Cache visual style summaries** - Don't regenerate every time
2. **Use heuristics for scene transformation** - Skip GPT when possible
3. **Generate 2-3 variants, not 4** - Balance choice vs cost
4. **Reuse backgrounds** - Same background, different text overlays

---

## Integration Checklist

When integrating into an endpoint:

- [ ] Generate or load cached visual style summary
- [ ] Transform user prompt to scene description
- [ ] Build clean image prompt (no text/logos)
- [ ] Generate multiple variants (2-3)
- [ ] Upload variants to storage
- [ ] Return array of variants to frontend
- [ ] Frontend displays variants for user selection
- [ ] Frontend overlays text/logos on selected variant

---

## Questions?

See full documentation:
- [`PHASE1_USAGE_EXAMPLES.md`](./PHASE1_USAGE_EXAMPLES.md) - Detailed examples
- [`PHASE1_COMPLETION_REPORT.md`](../../PHASE1_COMPLETION_REPORT.md) - Complete technical details

Next: **Phase 2** will integrate these utilities into actual endpoints.




