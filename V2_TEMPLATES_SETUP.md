# V2 Templates System - Type Setup

This document describes the v2 templates system types that have been added to the codebase.

## Summary

This is a **type-only setup** with no behavioral changes. All existing v1 templates continue to work as before. The v2 types provide a foundation for future enhancements to the templates system.

## What Was Added

### 1. New Types File: `src/types/campaign.ts`

This file contains all the v2 template system type definitions:

#### Core Types

- **`BrandSettings`**: Brand configuration with colors, fonts, and tone of voice
  - `primary`, `secondary`, `accent`, `neutral` colors
  - Optional `fontFamily` and `toneOfVoice`

- **`SocialCopy`**: Social media copy variants
  - Platform-specific (Instagram, Facebook, LinkedIn)
  - Variant types (short, long, story, carousel)

- **`CreativeData`**: Data structure for creative content
  - Text fields: `heading_1`, `heading_2`, `body`, `description`, `cta`
  - Media fields: `image_main`, `icon_main`
  - Flexible `extra` field for additional data

#### Layer System

- **`LayerRole`**: Semantic roles for layers
  - `heading_1`, `heading_2`, `body`, `cta`
  - `image_main`, `icon_main`, `background`

- **`BrandColorRole`**: Brand color mapping
  - `primary`, `secondary`, `accent`, `neutral`, `none`

- **`LayerType`**: Physical layer types
  - `text`, `svg`, `image`, `icon`

- **`LayerDefinition`**: Complete layer specification
  - Position and size (`x`, `y`, `width`, `height`, `zIndex`)
  - Layout controls (`editable`, `lockedLayout`)
  - Type-specific properties (text, SVG, image, icon)
  - Brand color bindings
  - Industry visibility rules

#### Template and Campaign Types

- **`CreativeTemplate`**: Template definition (v2)
  - Metadata (id, name, description, aspectRatio)
  - Canvas dimensions
  - **`templateVersion`** flag: `'v1' | 'v2'`
  - Array of `LayerDefinition`s

- **`CreativeInstance`**: Individual creative instance
  - Template reference
  - Creative data

- **`IndustryConfig`**: Industry-specific defaults
  - Icon, image, and text defaults per industry

- **`Campaign`**: Campaign definition (v2)
  - Metadata (id, name, industry)
  - **`templatesVersion`** flag: `'v1' | 'v2'`
  - Brand settings
  - Array of creative instances
  - Social copy variants

### 2. Updated `src/config/creativeTemplates.ts`

- Added optional `templateVersion?: 'v1' | 'v2'` field to `CreativeTemplate` interface
- All existing templates now explicitly set `templateVersion: 'v1'` for clarity
- **Backwards compatible**: Templates without this field default to v1 behavior

### 3. Updated `src/pages/Home.tsx`

- Added optional `templatesVersion?: 'v1' | 'v2'` field to local `Campaign` interface

### 4. New Types Index: `src/types/index.ts`

Central export point for all type definitions, making imports easier:

```typescript
import { Campaign, BrandSettings, CreativeTemplate } from '@/types';
```

## Version Flags

Two key flags differentiate v1 and v2:

1. **`templateVersion`** (on `CreativeTemplate`): Indicates the template structure version
2. **`templatesVersion`** (on `Campaign`): Indicates which template system the campaign uses

Both default to `'v1'` for backwards compatibility.

## Usage Example

```typescript
import { Campaign, BrandSettings, CreativeInstance } from '@/types/campaign';

// Create a v2 campaign
const campaign: Campaign = {
  id: '123',
  name: 'Holiday Sale',
  industry: 'retail',
  templatesVersion: 'v2',
  brandSettings: {
    primary: '#FF0000',
    secondary: '#00FF00',
    accent: '#0000FF',
    neutral: '#CCCCCC',
    fontFamily: 'Inter',
    toneOfVoice: 'Professional and friendly',
  },
  creatives: [
    {
      id: 'creative-1',
      templateId: 'holiday-template-1',
      data: {
        heading_1: 'Big Holiday Sale',
        cta: 'Shop Now',
        image_main: 'https://example.com/image.jpg',
      },
    },
  ],
  socialCopy: [
    {
      id: 'copy-1',
      platform: 'instagram',
      variant: 'short',
      text: 'Check out our holiday sale! 🎄',
    },
  ],
};
```

## Backwards Compatibility

✅ All existing code continues to work without changes
✅ Existing v1 templates are explicitly marked with `templateVersion: 'v1'`
✅ New fields are optional and have sensible defaults
✅ No behavioral changes—this is purely a type system enhancement

## Next Steps

To implement v2 template functionality:

1. Create v2 template definitions using the new `LayerDefinition` structure
2. Update the renderer to handle v2 layers
3. Build UI components for editing v2 campaigns
4. Migrate or create campaigns with `templatesVersion: 'v2'`
5. Update the backend to handle v2 campaign generation

## Files Changed

- ✅ `src/types/campaign.ts` (new)
- ✅ `src/types/index.ts` (new)
- ✅ `src/config/creativeTemplates.ts` (updated)
- ✅ `src/pages/Home.tsx` (updated)

## Verification

- ✅ TypeScript compilation: No errors
- ✅ Linter: No errors
- ✅ All existing templates marked as v1
- ✅ Types are properly exported


