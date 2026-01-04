# SVG-Based Template Architecture

## ✅ Implementation Complete

The platform now uses **raw SVG templates** with simple string replacement for rendering. This approach:
- ✅ Matches Figma designs pixel-perfect
- ✅ Uses standard SVG (no foreignObject)
- ✅ Future-ready for Fabric.js drag-and-drop
- ✅ Simple and maintainable

## 🏗️ Architecture Overview

### 1. Storage Layer
**File**: `src/config/svgTemplates.ts`

Stores raw SVG strings with:
- CSS variables for brand colors (`--primary`, `--secondary`, `--text-main`)
- Element IDs for text replacement (`id="t1-headline-1"`)
- Element IDs for image replacement (`id="t3-img-a"`)

### 2. Renderer Layer
**File**: `src/components/SVGTemplateRenderer.tsx`

Simple string replacement engine that:
1. **Injects brand colors** → Replaces `:root { }` CSS block
2. **Replaces text** → Finds `<text id="...">` and updates content
3. **Replaces images** → Finds `<image id="..." href="...">` and updates href

### 3. Unified Renderer
**File**: `src/components/UnifiedCreativeRenderer.tsx`

Routes to appropriate renderer:
- SVG templates → `SVGTemplateRenderer`
- Layer templates → `CreativeRenderer` (legacy Valentine's templates)

### 4. Integration
**File**: `src/pages/CampaignDetail.tsx`

Uses `UnifiedCreativeRenderer` to automatically select the right renderer.

---

## 📋 Adding New SVG Templates

### Step 1: Create SVG String

```typescript
const MY_TEMPLATE_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      :root {
        --primary: #EA2B45;
        --secondary: #FFEEF2;
        --text-main: #D9384E;
      }
      .bg-primary { fill: var(--primary); }
      .text-color { fill: var(--text-main); }
    </style>
  </defs>

  <!-- Background -->
  <rect width="1080" height="1350" class="bg-primary"/>
  
  <!-- Editable Text -->
  <text id="my-headline" x="540" y="400" class="text-color" font-size="120" text-anchor="middle">
    Default Headline
  </text>
  
  <!-- Editable Image -->
  <image id="my-image" x="100" y="500" width="880" height="600" href="" />
</svg>
`.trim();
```

### Step 2: Register Template

```typescript
// In src/config/svgTemplates.ts

export const svgTemplates: Record<string, SVGTemplate> = {
  'my_new_template': {
    id: 'my_new_template',
    name: 'My New Template',
    description: 'Description of template',
    svg: MY_TEMPLATE_SVG,
    
    // Define editable text elements
    editableText: [
      {
        id: 'my-headline',              // SVG element ID
        label: 'Headline',              // UI label
        defaultValue: 'Default Headline',
        bind: 'header_text',            // Maps to creative.header_text
      },
    ],
    
    // Define editable image elements
    editableImages: [
      {
        id: 'my-image',                 // SVG element ID
        label: 'Main Image',            // UI label
        bind: 'background_image_url',   // Maps to creative.background_image_url
      },
    ],
    
    // Define color variables
    colorVariables: [
      { 
        variable: '--primary', 
        bind: 'cta_bg_color',           // Maps to creative.cta_bg_color
        fallback: '#EA2B45' 
      },
      { 
        variable: '--secondary', 
        bind: 'header_color',           // Maps to creative.header_color
        fallback: '#FFEEF2' 
      },
      { 
        variable: '--text-main', 
        bind: 'cta_text_color',         // Maps to creative.cta_text_color
        fallback: '#D9384E' 
      },
    ],
  },
};
```

### Step 3: Add to Campaign Preset

```typescript
// In src/config/campaignPresets.ts

creatives: [
  {
    layout_type: 'my_new_template',
    role: 'teaser',
    defaultHeader: 'Your Headline',
    defaultDescription: '',
    defaultCta: '',
    defaultContent: '',
  },
]
```

### Step 4: Deploy Backend

```bash
npx supabase functions deploy generate-campaign
```

---

## 🎨 How It Works

### Brand Color Injection

**Before:**
```xml
<style>
  :root {
    --primary: #EA2B45;
    --secondary: #FFEEF2;
  }
</style>
```

**After (with brand colors):**
```xml
<style>
  :root {
    --primary: #3B82F6;      /* User's brand primary */
    --secondary: #DBEAFE;    /* User's brand secondary */
  }
</style>
```

### Text Replacement

**Before:**
```xml
<text id="my-headline">Default Text</text>
```

**After:**
```xml
<text id="my-headline">User's Custom Headline</text>
```

### Image Replacement

**Before:**
```xml
<image id="my-image" href="" />
```

**After:**
```xml
<image id="my-image" href="https://storage.supabase.co/user-image.jpg" />
```

---

## 🔄 Rendering Flow

1. **User creates campaign** → Backend creates creatives in database
2. **UI requests creative** → Fetches creative data from database
3. **Renderer processes creative**:
   - Loads SVG template from `svgTemplates.ts`
   - Injects `creative.cta_bg_color` → `--primary`
   - Replaces text in `id="t1-headline-1"` with `creative.header_text`
   - Replaces image `href` in `id="t3-img-a"` with `creative.background_image_url`
4. **Display SVG** → Rendered using `dangerouslySetInnerHTML`
5. **Download** → Convert SVG to PNG using canvas

---

## 📦 Data Flow

```
Database (creative record)
  ↓
{
  layout_type: 'monthly_reset_take_what_you_need',
  header_text: 'CUSTOM HEADLINE',
  cta_bg_color: '#3B82F6',
  ...
}
  ↓
UnifiedCreativeRenderer
  ↓
getSVGTemplate('monthly_reset_take_what_you_need')
  ↓
SVGTemplateRenderer
  ↓
processTemplate(template, creative)
  ├─ injectBrandColors()
  ├─ replaceTextContent()
  └─ replaceImageHrefs()
  ↓
Final SVG String
  ↓
dangerouslySetInnerHTML
  ↓
Displayed to User
```

---

## 🚀 Future: Fabric.js Integration

The SVG structure is **Fabric.js ready**:

```typescript
// Future implementation
import { fabric } from 'fabric';

// Load SVG into Fabric canvas
fabric.loadSVGFromString(svgString, (objects, options) => {
  const canvas = new fabric.Canvas('editor');
  const group = fabric.util.groupSVGElements(objects, options);
  canvas.add(group);
  
  // Now users can drag elements, resize, edit
  canvas.renderAll();
});
```

### Why This Works
- ✅ Standard SVG elements (`<rect>`, `<text>`, `<image>`)
- ✅ No `<foreignObject>` (Fabric doesn't support it)
- ✅ CSS classes and variables are preserved
- ✅ Element IDs are retained for programmatic access

---

## 📊 Current Templates

### Monthly Reset Campaign

1. **Take What You Need**
   - ID: `monthly_reset_take_what_you_need`
   - Editable: 2 text elements
   - Images: None
   - Status: ✅ Implemented

2. **Running On Fumes**
   - ID: `monthly_reset_running_on_fumes`
   - Editable: 3 text elements (intro, line1, line2, cta)
   - Images: None
   - Status: ✅ Implemented

3-5: **Ready for your SVG code** 🎨

---

## 🛠️ Development Workflow

### Adding Your Figma SVG

1. **Export from Figma** → Copy SVG code
2. **Add to `svgTemplates.ts`** → Create new template
3. **Define metadata** → Specify editable text/images/colors
4. **Add to campaign preset** → Configure default values
5. **Test locally** → `npm run dev`
6. **Deploy backend** → `npx supabase functions deploy generate-campaign`
7. **Test in production** → Create campaign and verify

### Testing Checklist
- [ ] Brand colors apply correctly
- [ ] Text replacement works
- [ ] Image replacement works (if applicable)
- [ ] SVG renders without errors
- [ ] Download as PNG works
- [ ] Scales correctly in preview
- [ ] No console errors

---

## 🎯 MVP vs Future

### ✅ MVP (Current)
- Raw SVG storage
- Simple string replacement
- Brand color injection
- Text/image replacement
- PNG download

### 🔮 Future Enhancements
- Fabric.js drag-and-drop editor
- Real-time collaborative editing
- Animation support (SMIL/CSS)
- Layer locking/visibility
- Undo/redo
- Template versioning
- A/B testing

---

## 📝 Best Practices

### SVG Structure
1. **Use CSS variables** for all brand-customizable colors
2. **Add unique IDs** to editable text elements
3. **Add unique IDs** to editable image elements
4. **Keep structure flat** (avoid deep nesting)
5. **Use standard elements** (no foreignObject)
6. **Include web fonts** via `@import` in `<style>`

### Naming Conventions
- Template IDs: `campaign_template_name` (snake_case)
- Element IDs: `t1-headline-1`, `t2-cta`, `t3-img-a` (kebab-case)
- CSS variables: `--primary`, `--secondary`, `--text-main` (kebab-case)

### Performance
- Keep SVG file size < 50KB
- Optimize paths (use Figma's "Flatten" feature)
- Avoid filter effects (they're slow)
- Use `<defs>` for repeated elements

---

## 🐛 Troubleshooting

### Template Not Rendering
- Check `svgTemplates.ts` for template ID
- Verify element IDs match metadata
- Check browser console for errors

### Colors Not Applying
- Verify CSS variable names match
- Check creative has color fields populated
- Ensure `:root { }` block exists in SVG

### Text Not Replacing
- Verify element ID exists in SVG
- Check `bind` field matches creative property
- Look for typos in element IDs

### Images Not Showing
- Verify `href` or `xlink:href` attribute
- Check image URL is accessible
- Verify element ID matches metadata

---

## 📚 Additional Resources

- [SVG Specification](https://www.w3.org/TR/SVG2/)
- [Fabric.js Documentation](http://fabricjs.com/docs/)
- [CSS Variables in SVG](https://css-tricks.com/css-variables-in-svgs/)

---

## 🎉 Summary

You now have a **production-ready SVG template system** that:
- Uses your exact Figma designs
- Supports brand customization
- Works with standard SVG
- Is ready for Fabric.js integration
- Is simple and maintainable

Just add your remaining 3 SVG templates and you're done! 🚀



