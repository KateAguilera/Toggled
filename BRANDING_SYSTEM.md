# Brand Color Application System

## Overview

The branding system allows v2 templates to dynamically adapt their colors based on a campaign's `BrandSettings`. This enables consistent brand identity across all creatives in a campaign while maintaining design flexibility.

---

## Brand Color Annotations

### Template: `monthly_reset_running_on_fumes` (V2)

The v2 reference template now has proper brand color role annotations:

| Layer ID | Type | Role | Brand Color Role | Is Brand Color | Default Color | Purpose |
|----------|------|------|------------------|----------------|---------------|---------|
| `bg` | svg | background | **primary** | ✅ true | #EA2B45 | Main background (red) |
| `intro` | text | heading_2 | **none** | ❌ false | #FFFFFF | Static intro text (white) |
| `headline-1` | text | heading_1 | **none** | ❌ false | #FFFFFF | Main headline (white) |
| `cta-text` | text | cta | **accent** | ✅ true | #D9384E | CTA text (accent pink) |

### Brand Color Role Strategy

**Brand-Mapped Layers:**
- **Background (primary):** Main red background - adapts to brand's primary color
- **CTA Text (accent):** Dark pink CTA - adapts to brand's accent color

**Fixed Colors (Not Brand-Mapped):**
- **Intro/Headline Text (none):** White text - stays white for readability regardless of brand

### SVG Background Details

The background SVG layer contains multiple elements but is treated as a single unit:
- Main background rect: Uses primary brand color
- Decorative blob shape: Uses secondary brand color (in SVG hardcoded)
- CTA strip: Uses secondary brand color (in SVG hardcoded)

**Note:** The SVG internally references multiple colors, but the layer as a whole is mapped to `'primary'`. For more granular control, the SVG could be split into multiple layers or use CSS variables for multi-color brand mapping.

---

## Utility Functions

### Location

**File:** `src/utils/branding.ts`

All brand color application logic is centralized in this file.

---

## Core Functions

### 1. `applyBrandToLayer()`

Applies brand colors to a single layer based on its brand color role.

**Signature:**
```typescript
function applyBrandToLayer(
  layer: LayerDefinition,
  brand: BrandSettings
): LayerDefinition
```

**Behavior:**
- If `layer.isBrandColour` is false or `brandColorRole` is 'none', returns layer unchanged
- Maps `brandColorRole` to corresponding color in `BrandSettings`:
  - `'primary'` → `brand.primary`
  - `'secondary'` → `brand.secondary`
  - `'accent'` → `brand.accent`
  - `'neutral'` → `brand.neutral`
- Returns new layer with `defaultColor` set to the brand color
- If brand color is not defined, returns layer unchanged

**Example:**
```typescript
import { applyBrandToLayer } from '@/utils/branding';

const layer: LayerDefinition = {
  id: 'bg',
  type: 'svg',
  role: 'background',
  brandColorRole: 'primary',
  isBrandColour: true,
  defaultColor: '#EA2B45',
  // ...other properties
};

const brand: BrandSettings = {
  primary: '#FF5733',
  secondary: '#C70039',
  accent: '#900C3F',
  neutral: '#F5F5F5',
};

const brandedLayer = applyBrandToLayer(layer, brand);
// brandedLayer.defaultColor === '#FF5733'
```

---

### 2. `applyBrandToTemplate()`

Applies brand colors to all layers in a template.

**Signature:**
```typescript
function applyBrandToTemplate(
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeTemplate
```

**Behavior:**
- Only processes v2 templates (`templateVersion === 'v2'`)
- Returns v1 templates unchanged
- Maps `applyBrandToLayer()` over all layers
- Returns new template with brand-adjusted layers

**Example:**
```typescript
import { applyBrandToTemplate } from '@/utils/branding';
import { getTemplateById } from '@/config/creativeTemplates';

const template = getTemplateById('monthly_reset_running_on_fumes');
const brand = {
  primary: '#1E90FF',
  secondary: '#87CEEB',
  accent: '#4169E1',
  neutral: '#F0F8FF',
};

const brandedTemplate = applyBrandToTemplate(template, brand);
// All layers with isBrandColour: true now use brand colors
```

---

### 3. `applyBrandToCreative()`

Applies brand settings to a creative instance.

**Signature:**
```typescript
function applyBrandToCreative(
  creative: CreativeInstance,
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeInstance
```

**Behavior:**
- Currently returns creative unchanged
- In v2 architecture, colors are stored in templates, not creative instances
- Creative instances only store data bindings (text, images, etc.)
- Brand colors are applied at the template level via `applyBrandToTemplate()`

**Rationale:**
- `CreativeInstance.data` contains content (heading_1, cta, etc.), not styling
- Colors live in `LayerDefinition` within templates
- This separation keeps creative data independent of brand styling

**Example:**
```typescript
import { applyBrandToCreative } from '@/utils/branding';

const creative: CreativeInstance = {
  id: 'creative-1',
  templateId: 'monthly_reset_running_on_fumes',
  data: {
    heading_1: 'NEED A BREAK?',
    cta: 'BOOK NOW',
  },
};

// Returns creative unchanged (colors applied at template level)
const result = applyBrandToCreative(creative, template, brand);
```

---

### 4. `applyBrandToCampaign()`

Applies brand colors to all creatives in a campaign.

**Signature:**
```typescript
function applyBrandToCampaign(
  campaign: Campaign,
  templates: CreativeTemplate[]
): Campaign
```

**Behavior:**
- Only processes v2 campaigns (`templatesVersion === 'v2'`)
- Returns v1 campaigns unchanged
- Currently returns campaign unchanged (brand applied at render time)
- Exists as a conceptual API for future enhancements

**Note:** In the current architecture, brand colors are applied at render time by calling `applyBrandToTemplate()` for each creative's template. This function provides a consistent API for potential future use cases like pre-computing or caching brand-adjusted templates.

**Example:**
```typescript
import { applyBrandToCampaign } from '@/utils/branding';
import { getAllTemplates } from '@/config/creativeTemplates';

const campaign: Campaign = {
  id: 'campaign-1',
  name: 'Monthly Reset',
  industry: 'wellness',
  templatesVersion: 'v2',
  brandSettings: {
    primary: '#FF6B6B',
    secondary: '#FFE66D',
    accent: '#4ECDC4',
    neutral: '#F7FFF7',
  },
  creatives: [/* ... */],
  socialCopy: [/* ... */],
};

const templates = getAllTemplates();
const brandedCampaign = applyBrandToCampaign(campaign, templates);
```

---

## Helper Functions

### `getBrandedTemplateForCreative()`

Get a brand-adjusted template for a specific creative.

**Signature:**
```typescript
function getBrandedTemplateForCreative(
  creative: CreativeInstance,
  template: CreativeTemplate,
  brand: BrandSettings
): CreativeTemplate
```

**Use Case:** When rendering a single creative

**Example:**
```typescript
const brandedTemplate = getBrandedTemplateForCreative(
  creative,
  template,
  campaign.brandSettings
);

// Pass brandedTemplate to renderer
<CreativeRenderer template={brandedTemplate} data={creative.data} />
```

---

### `getBrandedTemplatesForCampaign()`

Get all templates for a campaign with brand colors applied.

**Signature:**
```typescript
function getBrandedTemplatesForCampaign(
  campaign: Campaign,
  templates: CreativeTemplate[]
): Map<string, CreativeTemplate>
```

**Use Case:** Batch processing all creatives in a campaign

**Returns:** Map of templateId → branded template

**Example:**
```typescript
const brandedTemplates = getBrandedTemplatesForCampaign(campaign, allTemplates);

campaign.creatives.forEach(creative => {
  const template = brandedTemplates.get(creative.templateId);
  // Render with branded template
});
```

---

### `layerUsesBrandColors()`

Check if a layer uses brand colors.

**Signature:**
```typescript
function layerUsesBrandColors(layer: LayerDefinition): boolean
```

**Example:**
```typescript
if (layerUsesBrandColors(layer)) {
  // This layer will be recolored based on brand
}
```

---

### `getLayerColor()`

Get the resolved color for a layer (considering brand colors).

**Signature:**
```typescript
function getLayerColor(
  layer: LayerDefinition,
  brand?: BrandSettings
): string | undefined
```

**Behavior:**
- If brand is provided and layer uses brand colors, returns brand color
- Otherwise returns `layer.defaultColor`

**Example:**
```typescript
const color = getLayerColor(layer, campaign.brandSettings);
// Use this color when rendering the layer
```

---

## Usage Patterns

### Pattern 1: Rendering a Single Creative

```typescript
import { getBrandedTemplateForCreative } from '@/utils/branding';
import { getTemplateById } from '@/config/creativeTemplates';

// Get the template
const template = getTemplateById(creative.templateId);

// Apply brand colors
const brandedTemplate = getBrandedTemplateForCreative(
  creative,
  template,
  campaign.brandSettings
);

// Render with branded template
<UnifiedCreativeRenderer
  template={brandedTemplate}
  creative={creative}
/>
```

---

### Pattern 2: Rendering All Creatives in a Campaign

```typescript
import { getBrandedTemplatesForCampaign } from '@/utils/branding';
import { getAllTemplates } from '@/config/creativeTemplates';

// Get all templates with brand applied
const allTemplates = getAllTemplates();
const brandedTemplates = getBrandedTemplatesForCampaign(campaign, allTemplates);

// Render each creative
campaign.creatives.map(creative => {
  const template = brandedTemplates.get(creative.templateId);
  return (
    <CreativeCard
      key={creative.id}
      creative={creative}
      template={template}
    />
  );
});
```

---

### Pattern 3: Checking Layer Colors at Runtime

```typescript
import { getLayerColor } from '@/utils/branding';

template.layers.forEach(layer => {
  const color = getLayerColor(layer, campaign.brandSettings);
  
  if (layer.type === 'svg') {
    // Use color in SVG rendering
    svgElement.style.fill = color;
  } else if (layer.type === 'text') {
    // Use color for text
    textElement.style.color = color;
  }
});
```

---

## Future UI Integration

### Campaign Workspace: "Apply Brand to All"

```typescript
import { applyBrandToCampaign } from '@/utils/branding';

function CampaignWorkspace({ campaign }: Props) {
  const handleApplyBrand = () => {
    const templates = getAllTemplates();
    const brandedCampaign = applyBrandToCampaign(campaign, templates);
    
    // Trigger re-render with branded campaign
    // In practice, brand is applied at render time automatically
    toast.success('Brand colors applied to all creatives');
  };

  return (
    <Button onClick={handleApplyBrand}>
      Apply Brand to All Creatives
    </Button>
  );
}
```

---

## Backwards Compatibility

### V1 Templates
- All branding functions check for `templateVersion === 'v2'`
- V1 templates are returned unchanged
- No impact on existing v1 behavior

### V1 Campaigns
- Functions check for `templatesVersion === 'v2'`
- V1 campaigns are processed with v1 logic
- Existing campaigns continue to work as before

---

## Type Definitions

### BrandSettings
```typescript
type BrandSettings = {
  primary: string;      // Main brand color
  secondary: string;    // Secondary brand color
  accent: string;       // Accent/CTA color
  neutral: string;      // Neutral/background color
  fontFamily?: string;  // Brand font (future use)
  toneOfVoice?: string; // Brand voice (future use)
};
```

### BrandColorRole
```typescript
type BrandColorRole =
  | 'primary'    // Main brand color
  | 'secondary'  // Secondary brand color
  | 'accent'     // Accent/highlight color
  | 'neutral'    // Neutral/background color
  | 'none';      // Do not apply brand colors
```

---

## Testing Checklist

To verify the branding system works:

- [ ] Load a v2 campaign with brand settings
- [ ] Verify background uses `brand.primary` color
- [ ] Verify CTA text uses `brand.accent` color
- [ ] Verify headline/intro text stays white
- [ ] Change brand colors in campaign settings
- [ ] Verify all brand-mapped layers update
- [ ] Verify fixed-color layers (white text) don't change
- [ ] Test with v1 campaign - ensure no changes/errors
- [ ] Test with missing brand colors - ensure graceful fallback to defaults

---

## Documentation Files

- **This File:** `BRANDING_SYSTEM.md` - Complete branding system documentation
- **V2 Template Reference:** `V2_TEMPLATE_REFERENCE.md` - Template structure details
- **Types:** `src/types/campaign.ts` - Type definitions
- **Implementation:** `src/utils/branding.ts` - Utility functions


