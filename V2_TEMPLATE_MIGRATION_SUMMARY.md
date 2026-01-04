# V2 Template Migration - Summary

## ✅ Complete: "Running On Fumes" Template Migrated to V2

The `monthly_reset_running_on_fumes` template has been successfully converted to v2 structure as a reference pattern.

---

## Template Details

**Template ID:** `monthly_reset_running_on_fumes`  
**Template Name:** Monthly Reset - Running On Fumes  
**Version:** `v2` (upgraded from v1)  
**Canvas Size:** 1080x1350

---

## Layer Count & Roles

**Total Layers:** 4

### Layer Breakdown:

1. **Background (SVG)**
   - **Role:** `background`
   - **Type:** `svg`
   - **Contains:** Main background + decorative blob + CTA strip (all in one SVG)
   - **Brand Color:** Primary

2. **Intro Text**
   - **Role:** `heading_2`
   - **Type:** `text`
   - **Text:** "YOU'VE BEEN" (static)
   - **Brand Color:** None (fixed white)

3. **Main Headline**
   - **Role:** `heading_1`
   - **Type:** `text`
   - **Binds to:** `heading_1`
   - **Default:** "RUNNING ON\nFUMES?"
   - **Brand Color:** None (fixed white)

4. **CTA Text**
   - **Role:** `cta`
   - **Type:** `text`
   - **Binds to:** `cta`
   - **Default:** "IT'S TIME FOR A RESET."
   - **Brand Color:** Accent

---

## Role Mapping

| v2 Role | Layer ID | Purpose | TextBind | Editable |
|---------|----------|---------|----------|----------|
| `background` | `bg` | Full background with shapes | N/A | No |
| `heading_2` | `intro` | Static intro text | N/A | No |
| `heading_1` | `headline-1` | Main emotional headline | `heading_1` | Yes |
| `cta` | `cta-text` | Call-to-action | `cta` | Yes |

---

## Key Decisions & Assumptions

### Background as SVG
**Decision:** Combined 3 separate v1 shapes into 1 SVG layer
- Main background rect (1080x1350, primary brand color)
- Decorative blob shape (rounded rect, secondary brand color, 60% opacity)
- Bottom CTA strip (full width rect, secondary brand color)

**Rationale:** Simplified layer structure while maintaining visual design

### Font Sizes & Scaling

**heading_1 (Main headline):**
- Default: 120px
- Min: 80px (for longer AI-generated text)
- Max: 140px (for very short text)

**heading_2 (Intro text):**
- Default: 32px
- Min: 24px
- Max: 36px

**cta:**
- Default: 40px
- Min: 28px (for longer CTAs)
- Max: 48px (for short CTAs)

**Rationale:** Allows flexibility for AI-generated copy while maintaining design integrity

### Character Limits

- **heading_2:** 20 chars (static text, rarely changes)
- **heading_1:** 50 chars (~2-3 words per line × 2 lines)
- **cta:** 40 chars (one impactful sentence)

**Rationale:** Based on available visual space and typical wellness messaging patterns

### Multi-line Headlines
**Example:** `"RUNNING ON\nFUMES?"`

**Decision:** Use newline (`\n`) in `defaultText` rather than separate text layers

**Rationale:**
- Simpler than managing two heading layers
- Allows renderer to handle line breaks
- AI can generate single or multi-line headlines flexibly

### Brand Color Strategy

**Primary (Red):** Main background
- Layer: `bg` SVG
- Default: `#EA2B45`

**Secondary (Light Pink):** Decorative accents
- Layer: `bg` SVG (blob + strip)
- Default: `#FFEEF2`

**Accent (Dark Pink):** CTA emphasis
- Layer: `cta-text`
- Default: `#D9384E`

**Fixed White:** Readable text
- Layers: `intro`, `headline-1`
- Not brand-mapped

---

## What Changed from V1

### Removed:
- ❌ Logo layer (handled separately in v2)
- ❌ Separate shape layers for background elements
- ❌ Old v1 bindings (`creative.header_text`, `creative.cta_text`)

### Added:
- ✅ Single SVG background layer
- ✅ New v2 text bindings (`heading_1`, `cta`)
- ✅ Font scaling constraints (`minFontSize`, `maxFontSize`)
- ✅ Character limits (`maxChars`)
- ✅ Explicit brand color roles

### Updated:
- ✅ `templateVersion: 'v1'` → `'v2'`
- ✅ Layer types use v2 LayerType (`svg`, `text`)
- ✅ Roles use v2 LayerRole (`background`, `heading_1`, `heading_2`, `cta`)

---

## Verification

✅ **TypeScript Compilation:** Passing  
✅ **Build:** Successful  
✅ **Other Templates:** Unaffected (still v1)  
✅ **Type Safety:** All v2 types properly applied  

---

## Files Modified

- `src/config/creativeTemplates.ts` - Updated `monthly_reset_running_on_fumes` template

---

## Next Steps

To use this v2 template:

1. **Create a creative instance:**
   ```typescript
   const creativeData: CreativeData = {
     heading_1: "NEED A\nBREAK?",
     cta: "SCHEDULE YOUR WELLNESS DAY",
   };
   ```

2. **Implement v2 renderer** that:
   - Renders SVG backgrounds with brand color substitution
   - Binds text layers to `CreativeData` fields
   - Applies font scaling based on text length
   - Respects character limits

3. **Migrate other templates** using this as a reference pattern

---

## Migration Pattern Reference

For converting other templates to v2:

1. Set `templateVersion: 'v2'`
2. Convert background shapes → single SVG layer
3. Map text layers to v2 roles (`heading_1`, `heading_2`, `body`, `cta`)
4. Use v2 text bindings (field names from `CreativeData`)
5. Add constraints: `maxChars`, `minFontSize`, `maxFontSize`
6. Set brand color roles appropriately
7. Test thoroughly

See `V2_TEMPLATE_REFERENCE.md` for complete details.

---

## Documentation

- **Technical Details:** `V2_TEMPLATE_REFERENCE.md`
- **Type Definitions:** `src/types/campaign.ts`
- **V2 Types Setup:** `V2_TEMPLATES_SETUP.md`


