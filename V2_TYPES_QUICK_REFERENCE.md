# V2 Templates - Quick Type Reference

## Import Types

```typescript
// Option 1: Import from central index
import { Campaign, BrandSettings, CreativeTemplate } from '@/types';

// Option 2: Import directly from campaign types
import { Campaign, BrandSettings, CreativeTemplate } from '@/types/campaign';
```

## Type Hierarchy

```
Campaign
├── id: string
├── name: string
├── industry: string
├── templatesVersion: 'v1' | 'v2'
├── brandSettings: BrandSettings
├── creatives: CreativeInstance[]
└── socialCopy: SocialCopy[]

BrandSettings
├── primary: string
├── secondary: string
├── accent: string
├── neutral: string
├── fontFamily?: string
└── toneOfVoice?: string

CreativeInstance
├── id: string
├── templateId: string
└── data: CreativeData

CreativeData
├── heading_1?: string
├── heading_2?: string
├── body?: string
├── description?: string
├── cta?: string
├── image_main?: string
├── icon_main?: string
└── extra?: Record<string, string>

CreativeTemplate
├── id: string
├── name: string
├── aspectRatio: string
├── canvasWidth: number
├── canvasHeight: number
├── description: string
├── templateVersion: 'v1' | 'v2'
└── layers: LayerDefinition[]

LayerDefinition
├── id: string
├── type: LayerType ('text' | 'svg' | 'image' | 'icon')
├── role: LayerRole ('heading_1' | 'heading_2' | 'body' | 'cta' | 'image_main' | 'icon_main' | 'background')
├── editable: boolean
├── lockedLayout: boolean
├── x, y, width, height, zIndex: number
├── [text properties]: textBind, defaultText, fontFamily, fontSize, etc.
├── [image properties]: imgBind, defaultImage
├── [icon properties]: iconBind, defaultIcon
├── [color properties]: brandColorRole, isBrandColour, defaultColor
└── industryVisibility?: string[]
```

## Creating a V2 Template

```typescript
import { CreativeTemplate, LayerDefinition } from '@/types/campaign';

const myV2Template: CreativeTemplate = {
  id: 'my-template-v2',
  name: 'My V2 Template',
  aspectRatio: '1080x1350',
  canvasWidth: 1080,
  canvasHeight: 1350,
  description: 'A new v2 template',
  templateVersion: 'v2', // Important!
  layers: [
    {
      id: 'bg',
      type: 'image',
      role: 'background',
      editable: false,
      lockedLayout: true,
      x: 0,
      y: 0,
      width: 1080,
      height: 1350,
      zIndex: 0,
      imgBind: 'image_main',
      defaultImage: '/assets/default-bg.jpg',
      brandColorRole: 'none',
      isBrandColour: false,
    },
    {
      id: 'heading',
      type: 'text',
      role: 'heading_1',
      editable: true,
      lockedLayout: false,
      x: 100,
      y: 200,
      width: 880,
      height: 120,
      zIndex: 10,
      textBind: 'heading_1',
      defaultText: 'Your Heading Here',
      fontFamily: 'Inter',
      fontSize: 64,
      fontWeight: 700,
      textAlign: 'center',
      brandColorRole: 'primary',
      isBrandColour: true,
    },
  ],
};
```

## Version Flags

| Flag | Location | Purpose | Values |
|------|----------|---------|--------|
| `templateVersion` | `CreativeTemplate` | Indicates template structure version | `'v1'` or `'v2'` |
| `templatesVersion` | `Campaign` | Indicates which template system the campaign uses | `'v1'` or `'v2'` |

## Brand Color Roles

Use these to automatically map brand colors to layers:

- `'primary'` - Main brand color
- `'secondary'` - Secondary brand color
- `'accent'` - Accent/CTA color
- `'neutral'` - Neutral/background color
- `'none'` - No brand color mapping

## Layer Roles

Semantic roles that map to `CreativeData` fields:

- `'heading_1'` - Primary heading
- `'heading_2'` - Secondary heading
- `'body'` - Body text
- `'cta'` - Call-to-action text
- `'image_main'` - Main image
- `'icon_main'` - Main icon
- `'background'` - Background layer

## Layer Types

Physical layer types:

- `'text'` - Text layer (uses `textBind`)
- `'svg'` - SVG graphic layer
- `'image'` - Image layer (uses `imgBind`)
- `'icon'` - Icon layer (uses `iconBind`)

## Existing V1 Templates

All existing templates in `src/config/creativeTemplates.ts` are marked as `templateVersion: 'v1'` and continue to work as before:

- `valentines_lovemode_card`
- `valentines_teaser_treat_yourself`
- `valentines_offer_special_grid`
- `valentines_lastcall_minimal`
- `valentines_scattered_sale`
- `monthly_reset_take_what_you_need`
- `monthly_reset_running_on_fumes`
- `monthly_reset_pick_your_vibe`
- `monthly_reset_fresh_feeling`
- `monthly_reset_time_is_ticking`


