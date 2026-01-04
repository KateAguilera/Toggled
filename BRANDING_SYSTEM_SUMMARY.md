# Brand Color System - Quick Summary

## ✅ Complete: Brand Color Application System

Brand color application utilities have been implemented for the v2 templates system.

---

## Template Annotations: `monthly_reset_running_on_fumes`

The v2 reference template is properly annotated with brand color roles:

| Layer | Type | Brand Color Role | Is Brand Color | Color |
|-------|------|------------------|----------------|-------|
| **Background** (`bg`) | svg | **primary** | ✅ Yes | Main red → Uses `brand.primary` |
| **Intro Text** (`intro`) | text | **none** | ❌ No | White → Stays white (readable) |
| **Main Headline** (`headline-1`) | text | **none** | ❌ No | White → Stays white (readable) |
| **CTA Text** (`cta-text`) | text | **accent** | ✅ Yes | Dark pink → Uses `brand.accent` |

**Summary:**
- 2 layers use brand colors (background, CTA)
- 2 layers use fixed colors (intro, headline) for readability
- Brand colors: Primary for background, Accent for CTA
- Fixed colors: White for text visibility

---

## Helper Functions Location

**File:** `src/utils/branding.ts`

All brand color application logic is centralized in this single file.

---

## Core Functions

### 1. `applyBrandToLayer(layer, brand)`
Maps a single layer's color based on its `brandColorRole`:
- `'primary'` → `brand.primary`
- `'secondary'` → `brand.secondary`
- `'accent'` → `brand.accent`
- `'neutral'` → `brand.neutral`
- `'none'` → unchanged

Returns layer with `defaultColor` set to brand color.

---

### 2. `applyBrandToTemplate(template, brand)`
Applies brand colors to all layers in a template.
- Only processes v2 templates
- Maps `applyBrandToLayer()` over all layers
- Returns new template with brand-adjusted layers

---

### 3. `applyBrandToCreative(creative, template, brand)`
Applies brand to a creative instance.
- Currently returns creative unchanged
- Colors live in templates, not creative instances
- Use `applyBrandToTemplate()` for the creative's template

---

### 4. `applyBrandToCampaign(campaign, templates)`
Applies brand colors to all creatives in a campaign.
- Only processes v2 campaigns
- Returns campaign unchanged (brand applied at render time)
- Provides consistent API for future enhancements

---

## Helper Functions

### `getBrandedTemplateForCreative(creative, template, brand)`
Get a brand-adjusted template for a single creative.

**Use Case:** Rendering one creative

---

### `getBrandedTemplatesForCampaign(campaign, templates)`
Get all templates for a campaign with brand colors applied.

**Returns:** Map of templateId → branded template

**Use Case:** Batch processing all creatives

---

### `layerUsesBrandColors(layer)`
Check if a layer uses brand colors.

---

### `getLayerColor(layer, brand?)`
Get the resolved color for a layer (considering brand).

---

## How They're Intended to Be Used

### Usage Pattern 1: Rendering a Single Creative

```typescript
import { getBrandedTemplateForCreative } from '@/utils/branding';

// Get template and apply brand
const template = getTemplateById(creative.templateId);
const brandedTemplate = getBrandedTemplateForCreative(
  creative,
  template,
  campaign.brandSettings
);

// Render
<CreativeRenderer template={brandedTemplate} data={creative.data} />
```

---

### Usage Pattern 2: Rendering All Creatives in a Campaign

```typescript
import { getBrandedTemplatesForCampaign } from '@/utils/branding';

// Get all branded templates at once
const brandedTemplates = getBrandedTemplatesForCampaign(
  campaign,
  allTemplates
);

// Render each creative with its branded template
campaign.creatives.map(creative => {
  const template = brandedTemplates.get(creative.templateId);
  return <CreativeCard creative={creative} template={template} />;
});
```

---

### Usage Pattern 3: Future UI - "Apply Brand to All" Button

```typescript
import { applyBrandToCampaign } from '@/utils/branding';

function handleApplyBrand() {
  const brandedCampaign = applyBrandToCampaign(campaign, templates);
  // In practice, brand is applied at render time automatically
  toast.success('Brand colors will be applied');
}
```

---

## Architecture Notes

### Why Creatives Remain Unchanged

In the v2 architecture:
- **CreativeInstance.data** contains content (text, images, etc.)
- **Template layers** contain styling (colors, fonts, positions)
- **Brand colors** are applied to templates, not creative instances

**Benefit:** Content and styling are decoupled, making it easy to rebrand without changing content.

### Render-Time Application

Brand colors are typically applied at render time:
1. Get the creative's template
2. Apply brand colors to the template using `applyBrandToTemplate()`
3. Render the creative with the brand-adjusted template

**Benefit:** No need to update database when brand changes - just apply brand at render time.

---

## Backwards Compatibility

✅ **V1 Templates:** Returned unchanged (checked via `templateVersion`)  
✅ **V1 Campaigns:** Returned unchanged (checked via `templatesVersion`)  
✅ **No Breaking Changes:** All functions gracefully handle v1 content  

---

## Type Safety

All functions use proper TypeScript types:
- `BrandSettings` - Brand color values
- `LayerDefinition` - Template layer structure
- `CreativeTemplate` - Template definition
- `CreativeInstance` - Creative data
- `Campaign` - Campaign structure

---

## Testing Status

✅ **TypeScript Compilation:** Passing  
✅ **Linter:** No errors  
✅ **Build:** Successful  
✅ **V1 Compatibility:** Maintained  

---

## Files Modified/Created

**Created:**
- ✅ `src/utils/branding.ts` - Brand color utilities
- ✅ `BRANDING_SYSTEM.md` - Complete documentation
- ✅ `BRANDING_SYSTEM_SUMMARY.md` - This quick reference

**No Changes To:**
- `src/config/creativeTemplates.ts` - Template already properly annotated
- `src/types/campaign.ts` - Types already defined

---

## Quick Example

```typescript
// 1. Define brand
const brand: BrandSettings = {
  primary: '#FF5733',
  secondary: '#C70039',
  accent: '#900C3F',
  neutral: '#F5F5F5',
};

// 2. Get template
const template = getTemplateById('monthly_reset_running_on_fumes');

// 3. Apply brand
const brandedTemplate = applyBrandToTemplate(template, brand);

// 4. Result
// - Background layer: #EA2B45 → #FF5733 (primary)
// - CTA text: #D9384E → #900C3F (accent)
// - Headline text: #FFFFFF → #FFFFFF (unchanged, fixed white)
```

---

## Next Steps

To integrate into UI:
1. Import functions from `src/utils/branding.ts`
2. Call `getBrandedTemplateForCreative()` before rendering
3. Pass branded template to renderer
4. Optionally add "Apply Brand" button using `applyBrandToCampaign()`

See `BRANDING_SYSTEM.md` for complete implementation details.


