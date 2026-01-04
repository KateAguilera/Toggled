# Brand Color Integration - Complete Implementation

## Overview

The brand color application system has been fully integrated across the UI. All components that render creatives now automatically apply brand colors to v2 templates while maintaining full backwards compatibility with v1 templates.

---

## Components Updated

### 1. **UnifiedCreativeRenderer** (Core Rendering Component)
**File:** `src/components/UnifiedCreativeRenderer.tsx`

**Role:** Central routing component that selects between SVGTemplateRenderer and CreativeRenderer based on template type.

**Changes:**
- Added optional `campaign` and `brandSettings` props
- Implemented automatic brand color application for v2 templates
- Added helper function `getBrandSettingsV2()` to convert database BrandSettings to v2 format
- Applied brand colors before passing templates to child renderers
- Maintains v1 compatibility (v1 templates bypass branding logic)

**Key Logic:**
```typescript
// Check if this is a v2 campaign
const isV2Campaign = campaign?.templates_version === 'v2';
const brandV2 = getBrandSettingsV2();

// Apply branding for v2 templates
if (isV2Campaign && layerTemplate.templateVersion === 'v2' && brandV2) {
  console.log('[UnifiedCreativeRenderer] Applying brand colors to v2 template:', creative.layout_type);
  layerTemplate = applyBrandToTemplate(layerTemplate, brandV2);
}
```

**Props Added:**
- `campaign?: Campaign | null` - The campaign object (contains `templates_version`)
- `brandSettings?: BrandSettings | null` - Database brand settings row

---

### 2. **CampaignDetail** (Campaign Overview Page)
**File:** `src/pages/CampaignDetail.tsx`

**Role:** Displays campaign information and grid of all creatives in a campaign.

**Changes:**
- Updated `UnifiedCreativeRenderer` call to pass `campaign` and `brandSettings` props
- No other changes needed (already loads both campaign and brandSettings)

**Before:**
```typescript
<UnifiedCreativeRenderer
  creative={creative}
  brandLogoUrl={brandSettings?.logo_url}
/>
```

**After:**
```typescript
<UnifiedCreativeRenderer
  creative={creative}
  brandLogoUrl={brandSettings?.logo_url}
  campaign={campaign}
  brandSettings={brandSettings}
/>
```

**Result:** All creative previews in the campaign grid now show brand colors for v2 templates.

---

### 3. **CreativeEditor** (Creative Editing Page)
**File:** `src/pages/CreativeEditor.tsx`

**Role:** Full-screen editor for individual creatives with live preview.

**Changes:**
- Updated `UnifiedCreativeRenderer` call to pass `campaign` and `brandSettings` props
- No other changes needed (already loads both campaign and brandSettings)

**Before:**
```typescript
<UnifiedCreativeRenderer
  creative={previewCreative}
  brandLogoUrl={resolvedBrandLogoUrl}
  editable={true}
  layerOverrides={layerOverrides}
  onTextEdit={handleInlineTextEdit}
  logoPosition={logoPosition}
  logoSize={logoSize}
/>
```

**After:**
```typescript
<UnifiedCreativeRenderer
  creative={previewCreative}
  brandLogoUrl={resolvedBrandLogoUrl}
  editable={true}
  layerOverrides={layerOverrides}
  onTextEdit={handleInlineTextEdit}
  logoPosition={logoPosition}
  logoSize={logoSize}
  campaign={campaign}
  brandSettings={brandSettings}
/>
```

**Result:** The live preview in the creative editor now shows brand colors for v2 templates.

---

## Data Flow

### How Brand Settings Are Passed

1. **Data Loading:**
   - `CampaignDetail` and `CreativeEditor` both fetch:
     - `campaign` (from `campaigns` table)
     - `brandSettings` (from `brand_settings` table)

2. **Prop Passing:**
   - Both components pass `campaign` and `brandSettings` to `UnifiedCreativeRenderer`

3. **Brand Conversion:**
   - `UnifiedCreativeRenderer` converts database BrandSettings to v2 format:
     ```typescript
     const getBrandSettingsV2 = (): BrandSettingsV2 | null => {
       // Maps database fields to v2 type:
       // - primary_colour → primary
       // - secondary_colour → secondary
       // - colors array → accent, neutral
       return {
         primary: brandSettings.primary_colour || colorsArray[0] || '#000000',
         secondary: brandSettings.secondary_colour || colorsArray[1] || '#FFFFFF',
         accent: colorsArray[2] || brandSettings.primary_colour || '#FF0000',
         neutral: colorsArray[3] || '#F5F5F5',
         brand_name: brandSettings.brand_name || '',
         fontFamily: brandSettings.font_family || undefined,
         toneOfVoice: brandSettings.tone_of_voice || undefined,
       };
     };
     ```

4. **Brand Application:**
   - For v2 campaigns with v2 templates, calls `applyBrandToTemplate()` from `src/utils/branding.ts`
   - The branded template is then passed to `CreativeRenderer`

5. **Rendering:**
   - `CreativeRenderer` receives the brand-adjusted template
   - Layers render with brand colors applied to their `defaultColor` property

---

## V1 vs V2 Behavior

### V1 Templates (Backwards Compatible)

**Detection:**
- `campaign.templates_version !== 'v2'` OR
- `template.templateVersion !== 'v2'`

**Behavior:**
- Original template is used unchanged
- No branding functions are called
- Colors come from template defaults or creative-specific overrides
- Renders exactly as before

**Example:**
```typescript
// V1 Campaign or V1 Template
if (!isV2Campaign || layerTemplate.templateVersion !== 'v2') {
  // Use original template - no branding applied
  return <CreativeRenderer template={layerTemplate} ... />;
}
```

---

### V2 Templates (With Branding)

**Detection:**
- `campaign.templates_version === 'v2'` AND
- `template.templateVersion === 'v2'` AND
- `brandSettings` is available

**Behavior:**
- Template is passed through `applyBrandToTemplate()`
- Layers with `isBrandColour: true` have colors mapped:
  - `brandColorRole: 'primary'` → `brand.primary`
  - `brandColorRole: 'secondary'` → `brand.secondary`
  - `brandColorRole: 'accent'` → `brand.accent`
  - `brandColorRole: 'neutral'` → `brand.neutral`
- Layers with `isBrandColour: false` or `brandColorRole: 'none'` remain unchanged
- Branded template is passed to renderer

**Example:**
```typescript
// V2 Campaign with V2 Template
if (isV2Campaign && layerTemplate.templateVersion === 'v2' && brandV2) {
  // Apply brand colors to template
  layerTemplate = applyBrandToTemplate(layerTemplate, brandV2);
}
return <CreativeRenderer template={layerTemplate} ... />;
```

---

## Brand Application Points

### Where Branding Happens

**Single Point of Application:** `UnifiedCreativeRenderer`

All branding logic is centralized in this component. This ensures:
- Consistency across all rendering contexts (editor, previews, grids)
- No code duplication
- Easy maintenance and updates
- Clear separation of concerns

### Where Branding Does NOT Happen

**Data Layer:**
- ❌ `Campaign.socialCopy` - Never modified by branding
- ❌ `CreativeInstance.data` - Never modified by branding
- ❌ Database - No updates to stored creatives/templates

**Render-Time Only:**
- ✅ Brand colors are applied at render time
- ✅ Templates are cloned and modified in memory
- ✅ Original template definitions remain unchanged

---

## Type Definitions

### Database BrandSettings (Source)
**From:** `supabase/types.ts`

```typescript
type BrandSettings = {
  id: string;
  workspace_id: string;
  brand_name: string;
  logo_url: string | null;
  primary_colour: string | null;
  secondary_colour: string | null;
  colors: string[] | null;
  colours: Json | null;
  font_family: string | null;
  tone_of_voice: string | null;
  // ... other fields
};
```

---

### V2 BrandSettings (Target)
**From:** `src/types/campaign.ts`

```typescript
type BrandSettings = {
  primary: string;
  secondary: string;
  accent: string;
  neutral: string;
  brand_name?: string;
  fontFamily?: string;
  toneOfVoice?: string;
};
```

---

## Testing Checklist

To verify the branding integration:

### V2 Campaign Testing
- [ ] Create a v2 campaign with brand settings
- [ ] Open campaign detail page
- [ ] Verify creative previews show brand colors
- [ ] Click "Edit Creative" on a v2 creative
- [ ] Verify editor preview shows brand colors
- [ ] Change brand colors in workspace settings
- [ ] Refresh and verify colors update everywhere

### V1 Campaign Testing (Backwards Compatibility)
- [ ] Open an existing v1 campaign
- [ ] Verify creatives render exactly as before
- [ ] Edit a v1 creative
- [ ] Verify no brand color application occurs
- [ ] Verify no errors in console

### Template-Specific Testing
- [ ] Test `monthly_reset_running_on_fumes` (v2 template)
  - [ ] Background should use `brand.primary`
  - [ ] CTA text should use `brand.accent`
  - [ ] Headline/intro text should stay white
- [ ] Test all other templates (v1 templates)
  - [ ] Should render unchanged
  - [ ] No brand colors applied

### Edge Cases
- [ ] Campaign without brand settings
  - [ ] Should gracefully fall back to template defaults
- [ ] Missing brand colors
  - [ ] Should use fallback defaults (#000000, #FFFFFF, etc.)
- [ ] Mixed v1/v2 templates in same campaign
  - [ ] v2 templates get branding, v1 don't

---

## Console Logging

The integration includes detailed console logging for debugging:

### Brand Application Logs
```
[UnifiedCreativeRenderer] Rendering creative: { layout_type: '...', campaign_version: 'v2', ... }
[UnifiedCreativeRenderer] Applying brand colors to v2 template: monthly_reset_running_on_fumes
```

### V1 Logs
```
[UnifiedCreativeRenderer] Rendering creative: { layout_type: '...', campaign_version: 'v1', ... }
[UnifiedCreativeRenderer] Using CreativeRenderer (v1 or no branding) for: ...
```

---

## Performance Considerations

### Efficient Implementation

1. **Render-Time Application:**
   - Brand colors applied only when rendering
   - No database updates needed
   - Instant preview of brand changes

2. **Lazy Evaluation:**
   - Brand conversion happens only when props are provided
   - V1 campaigns skip all branding logic

3. **Minimal Overhead:**
   - `applyBrandToTemplate()` creates a shallow clone
   - Only affected layers are modified
   - No impact on v1 template performance

---

## Future Enhancements

### Potential Improvements

1. **Brand Presets:**
   - Allow users to save multiple brand color schemes
   - Quick switch between brand variations

2. **Per-Creative Overrides:**
   - Allow specific creatives to override brand colors
   - Store overrides in `CreativeInstance.data`

3. **Advanced Color Mapping:**
   - Support for gradient brand colors
   - Multi-color roles (primary-light, primary-dark, etc.)

4. **SVG Template Support:**
   - Extend branding to `SVGTemplateRenderer`
   - Apply brand colors to SVG fill/stroke attributes

5. **Real-Time Brand Editor:**
   - Live brand color picker with instant preview
   - See all creatives update as you adjust colors

---

## Files Modified

### Core Files
- ✅ `src/components/UnifiedCreativeRenderer.tsx` - Core branding logic
- ✅ `src/pages/CampaignDetail.tsx` - Campaign grid branding
- ✅ `src/pages/CreativeEditor.tsx` - Editor preview branding
- ✅ `src/types/campaign.ts` - Added `brand_name` to v2 type

### Supporting Files (Already Implemented)
- `src/utils/branding.ts` - Brand application utilities
- `src/config/creativeTemplates.ts` - V2 template with brand roles

### Documentation
- `BRANDING_SYSTEM.md` - Complete system documentation
- `BRANDING_SYSTEM_SUMMARY.md` - Quick reference
- `BRANDING_INTEGRATION.md` - This file (integration details)

---

## Summary

The brand color system is now fully integrated across the application:

- ✅ All creative renders apply brand colors for v2 templates
- ✅ V1 templates remain completely unchanged
- ✅ Branding happens at render time (no data mutation)
- ✅ Single centralized implementation in `UnifiedCreativeRenderer`
- ✅ Automatic database-to-v2 type conversion
- ✅ Full backwards compatibility maintained

**Result:** Users with v2 campaigns will see consistent brand colors across all creatives in the campaign detail page, creative editor, and any other rendering contexts. V1 users experience no changes whatsoever.


