# V2 Template Reference - Monthly Reset "Running On Fumes"

## Overview

The `monthly_reset_running_on_fumes` template has been migrated to v2 structure as a reference pattern for future template conversions.

---

## Template Summary

**ID:** `monthly_reset_running_on_fumes`  
**Name:** Monthly Reset - Running On Fumes  
**Version:** `v2`  
**Canvas:** 1080x1350  
**Total Layers:** 4

---

## Layer Breakdown

### 1. Background Layer (SVG)
**ID:** `bg`  
**Type:** `svg`  
**Role:** `background`  
**Editable:** No  
**Locked Layout:** Yes  
**Brand Color Role:** `primary`

**SVG Content:**
- Main background rect (full canvas, brand primary color)
- Decorative blob shape at bottom (rounded rect, secondary color, 60% opacity)
- CTA strip at bottom (full width rect, secondary color)

**Default Color:** `#EA2B45` (red)

**Key Decision:**
- Combined all background shapes (background, decorative blob, CTA strip) into a single SVG layer
- This makes the background a cohesive unit while still supporting brand color theming
- The SVG uses fixed positions but can reference brand colors via CSS variables in the future

---

### 2. Intro Text (heading_2)
**ID:** `intro`  
**Type:** `text`  
**Role:** `heading_2`  
**Editable:** No (static text)  
**Locked Layout:** Yes

**Properties:**
- **Default Text:** "YOU'VE BEEN"
- **Font:** Inter, 700 weight
- **Size:** 32px (min: 24px, max: 36px)
- **Line Height:** 1.5
- **Letter Spacing:** 4px
- **Text Align:** center
- **Max Characters:** 20
- **Color:** White (#FFFFFF)
- **Brand Color:** None (fixed color)

**Positioning:**
- x: 90, y: 150
- width: 900, height: 50
- z-index: 10

**Purpose:** Static intro text that sets up the main headline

---

### 3. Main Headline (heading_1)
**ID:** `headline-1`  
**Type:** `text`  
**Role:** `heading_1`  
**Editable:** Yes  
**Locked Layout:** Yes

**Properties:**
- **Text Bind:** `heading_1`
- **Default Text:** "RUNNING ON\nFUMES?" (multi-line)
- **Font:** DM Serif Display, 400 weight
- **Size:** 120px (min: 80px, max: 140px)
- **Line Height:** 1.1
- **Letter Spacing:** 0
- **Text Align:** center
- **Max Characters:** 50
- **Color:** White (#FFFFFF)
- **Brand Color:** None (fixed color)

**Positioning:**
- x: 90, y: 270
- width: 900, height: 180
- z-index: 10

**Purpose:** Main emotional headline that captures burnout/exhaustion

**Notes:**
- Uses newline character (`\n`) for multi-line text
- Allows up to 50 characters (about 2 lines of impactful text)
- Font size can scale down to 80px for longer text while maintaining readability

---

### 4. CTA Text
**ID:** `cta-text`  
**Type:** `text`  
**Role:** `cta`  
**Editable:** Yes  
**Locked Layout:** Yes

**Properties:**
- **Text Bind:** `cta`
- **Default Text:** "IT'S TIME FOR A RESET."
- **Font:** Inter, 700 weight
- **Size:** 40px (min: 28px, max: 48px)
- **Line Height:** 1.5
- **Letter Spacing:** 0.5px
- **Text Align:** center
- **Max Characters:** 40
- **Color:** #D9384E (dark pink)
- **Brand Color Role:** `accent`

**Positioning:**
- x: 90, y: 1220
- width: 900, height: 70
- z-index: 10

**Purpose:** Call-to-action positioned on the bottom colored strip

**Notes:**
- Uses accent brand color for emphasis
- Positioned on the secondary-colored strip at bottom
- Can scale for slightly longer CTAs (up to 40 chars)

---

## Layer Roles Mapping

| v1 Field | v2 Role | v2 TextBind | Layer ID |
|----------|---------|-------------|----------|
| N/A (shapes) | `background` | N/A | `bg` |
| Static text | `heading_2` | N/A | `intro` |
| `header_text` | `heading_1` | `heading_1` | `headline-1` |
| `cta_text` | `cta` | `cta` | `cta-text` |

---

## Brand Color Strategy

### Primary Color (Red)
**Used for:** Main background
- **Layer:** `bg` SVG background rect
- **Brand Color Role:** `primary`
- **Default:** `#EA2B45`

### Secondary Color (Light Pink)
**Used for:** Decorative shapes
- **Layer:** `bg` SVG decorative blob + CTA strip
- **Brand Color Role:** `secondary`
- **Default:** `#FFEEF2`

### Accent Color (Dark Pink)
**Used for:** CTA text
- **Layer:** `cta-text`
- **Brand Color Role:** `accent`
- **Default:** `#D9384E`

### Fixed Colors (No Brand Mapping)
**Used for:** Text that should always be readable
- **Layers:** `intro`, `headline-1`
- **Brand Color Role:** `none`
- **Color:** White (#FFFFFF)

---

## Design Decisions & Assumptions

### 1. Background as Single SVG
**Decision:** Combine all background elements (main bg, blob, strip) into one SVG layer

**Rationale:**
- Simplifies the layer structure
- Ensures background elements stay synchronized
- SVG can reference brand colors via inline styles
- Reduces complexity for v2 renderer

**Alternative Considered:** Separate layers for each shape
**Why Not:** Would require more complex z-index management and positioning logic

---

### 2. Font Size Ranges
**Assumptions made:**

**heading_1:**
- Default: 120px
- Min: 80px (for longer text like "NEED A MOMENT TO BREATHE?")
- Max: 140px (for very short text like "EXHAUSTED?")

**Rationale:** The main headline needs to be impactful but flexible enough for AI-generated copy that varies in length

**heading_2:**
- Default: 32px
- Min: 24px
- Max: 36px

**Rationale:** Static intro text doesn't need much scaling, but allowing slight adjustment maintains flexibility

**cta:**
- Default: 40px
- Min: 28px (for longer CTAs like "SCHEDULE YOUR WELLNESS APPOINTMENT")
- Max: 48px (for short CTAs like "RESET NOW")

**Rationale:** CTA needs to be bold but must fit in the 900px width strip

---

### 3. Character Limits
**Assumptions:**

- **heading_2:** 20 chars (e.g., "YOU'VE BEEN" = 11 chars)
- **heading_1:** 50 chars (allows ~2-3 words per line × 2 lines)
- **cta:** 40 chars (one strong sentence)

**Rationale:**
- Based on visual design space available
- Allows AI to generate varied copy while maintaining design integrity
- Tested against common wellness/self-care messaging patterns

---

### 4. Multi-line Text
**Decision:** Use `\n` in `defaultText` for heading_1

**Example:** `"RUNNING ON\nFUMES?"`

**Rationale:**
- Original design uses 2-line headline
- Single text layer is simpler than two heading layers
- Renderer can handle line breaks natively
- Allows AI to generate single or multi-line headlines flexibly

---

### 5. Removed Logo Layer
**Decision:** Logo not included in v2 template layers

**Rationale:**
- Logo is typically handled separately in the v2 system
- Logo positioning/display is a global setting, not template-specific
- Keeps template focused on content structure

**Future:** Logo can be added via separate logo overlay system

---

## Usage Example

When creating a creative instance with this v2 template:

```typescript
import type { CreativeInstance, CreativeData } from '@/types/campaign';

const creativeData: CreativeData = {
  heading_1: "FEELING\nOVERWHELMED?",
  cta: "BOOK YOUR RESET SESSION",
  // heading_2 not needed (static text)
};

const creativeInstance: CreativeInstance = {
  id: "creative-123",
  templateId: "monthly_reset_running_on_fumes",
  data: creativeData,
};
```

---

## Rendering Notes

For the v2 renderer implementation:

1. **Background Layer:** Render the SVG with brand color substitution
2. **Text Layers:** 
   - Apply `textBind` to connect to CreativeData
   - Use `defaultText` as fallback
   - Respect `maxChars` for text validation
   - Scale font size within `minFontSize` - `maxFontSize` range
3. **Brand Colors:**
   - Replace colors in SVG based on `brandColorRole`
   - For `role: 'none'`, use `defaultColor` as-is

---

## Testing Checklist

To verify this v2 template works:

- [ ] Template appears in template selector
- [ ] Background renders with correct shapes and colors
- [ ] Static intro text displays "YOU'VE BEEN"
- [ ] Main headline is editable and wraps to 2 lines
- [ ] CTA text is editable and displays on bottom strip
- [ ] Brand colors apply correctly (primary bg, secondary shapes, accent CTA)
- [ ] Text scales appropriately with different copy lengths
- [ ] Character limits are enforced (50 for headline, 40 for CTA)

---

## Migration Pattern for Other Templates

Use this template as a reference when converting other templates to v2:

1. **Set `templateVersion: 'v2'`**

2. **Convert background shapes to SVG:**
   ```typescript
   {
     type: 'svg',
     role: 'background',
     svgContent: `<svg>...</svg>`,
   }
   ```

3. **Map text layers to v2 roles:**
   - Main heading → `heading_1` with `textBind: 'heading_1'`
   - Subheading → `heading_2` with `textBind: 'heading_2'`
   - Body copy → `body` with `textBind: 'body'`
   - CTA → `cta` with `textBind: 'cta'`

4. **Add text constraints:**
   - `maxChars`, `minFontSize`, `maxFontSize`
   - Based on available space in design

5. **Set brand color roles:**
   - Primary backgrounds
   - Secondary accents
   - Fixed colors for readability

6. **Test thoroughly** before marking complete

---

## Files Modified

- ✅ `src/config/creativeTemplates.ts` - Template definition updated
- ✅ TypeScript compilation - Passing
- ✅ No other templates affected (still v1)


