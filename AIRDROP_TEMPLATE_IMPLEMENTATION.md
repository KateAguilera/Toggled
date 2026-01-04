# AirDrop Template Implementation Summary

## ✅ What Was Implemented

I've successfully added a new **AirDrop-style notification template** to your campaign system using a simple "fill in the blanks" placeholder approach.

---

## 🎨 Template Features

### Visual Design
- **AirDrop-style notification card** with white card on colorful wavy background
- **4:5 aspect ratio** (1080px × 1350px) - matches Figma design
- **Decorative wavy patterns** (cream/tan colors)
- **Action buttons** ("Ignore" / "Accept") at the bottom

### Editable Elements
1. **Headline** - Bold italic text (e.g., "AirDrop", "New Look Alert")
2. **Subheadline** - Regular text (e.g., "Nela would like to share a photo")
3. **Main Image** - Large photo display (795px × 646px)
4. **Primary Brand Color** - Background color (default: #FF3366)

### Default Placeholder Image
When `creative.background_image_url` is empty, the system uses:
```
https://media.istockphoto.com/id/1473203340/photo/face-beauty-and-satisfaction-with-a-model-black-woman-in-studio-on-a-gray-background-to.jpg?s=612x612&w=0&k=20&c=vlAmvWIRkthdr9bzHCXLHknRWawyIklPwyVDFsk3aaA=
```

---

## 📋 Files Modified

### 1. `src/config/svgTemplates.ts`
**Added:**
- `AIRDROP_NOTIFICATION_SVG` constant with SVG markup
- Template definition: `'airdrop_notification'`
- Placeholder system:
  - `{{AIRDROP_HEADLINE_PLACEHOLDER}}` → `creative.header_text`
  - `{{AIRDROP_SUBHEADLINE_PLACEHOLDER}}` → `creative.description_text`
  - `{{IMAGE_PLACEHOLDER}}` → `creative.background_image_url`
  - `--primary` CSS variable → `creative.cta_bg_color`

### 2. `src/components/SVGTemplateRenderer.tsx`
**Updated Functions:**

#### `replaceTextContent()`
- Added **simple placeholder replacement** method (Method 1)
- Converts element IDs to placeholder format: `id → {{ID_PLACEHOLDER}}`
- Example: `'airdrop-headline'` → `{{AIRDROP_HEADLINE_PLACEHOLDER}}`
- Falls back to regex ID-based replacement for legacy templates

#### `replaceImageHrefs()`
- Added **placeholder replacement** support: `{{IMAGE_PLACEHOLDER}}`
- Added **default image fallback** when `background_image_url` is empty
- Maintains backward compatibility with ID-based replacement

#### Container Styling
- Changed from fixed dimensions to **responsive with aspect ratio**
- Now uses `aspectRatio: '4 / 5'` CSS property
- Maintains 4:5 ratio while scaling to fit container

### 3. `src/config/campaignPresets.ts`
**Added:**
- New preset: `'airdrop_reveal'`
- Title: "AirDrop Reveal"
- Description: "Single-post notification-style reveal perfect for before/after, client showcases, or special announcements"
- Category: `"evergreen"`
- Template version: `v2`
- Default content:
  - Header: "New Look Alert"
  - Description: "Your transformation is ready to view"

### 4. `supabase/functions/generate-campaign/index.ts`
**Added:**
- Backend campaign preset definition (matches frontend)
- Enables campaign generation via edge function

---

## 🔧 How It Works

### Step 1: Campaign Creation
User creates a campaign with the "AirDrop Reveal" preset:

```typescript
POST /functions/v1/generate-campaign
{
  workspaceId: "abc-123",
  presetId: "airdrop_reveal",
  templatesVersion: "v2"
}
```

### Step 2: Database Record Creation
Backend creates a creative record:

```typescript
{
  layout_type: "airdrop_notification",
  header_text: "New Look Alert",
  description_text: "Your transformation is ready to view",
  background_image_url: null, // Will use default placeholder
  cta_bg_color: "#FF3366", // From brand settings or fallback
  show_header: true,
  show_logo: true,
  brand_logo_url: "https://storage.../logo.png"
}
```

### Step 3: Rendering Process
When the template is rendered:

#### A. Load SVG Template
```typescript
const template = getSVGTemplate('airdrop_notification');
// Contains: {{AIRDROP_HEADLINE_PLACEHOLDER}}, {{IMAGE_PLACEHOLDER}}, etc.
```

#### B. Replace Brand Colors
```typescript
// CSS variable replacement
:root { --primary: #FF3366; }
// Becomes ↓
:root { --primary: #3B82F6; } // User's brand color
```

#### C. Replace Text Placeholders
```typescript
// Simple string replacement
{{AIRDROP_HEADLINE_PLACEHOLDER}}
// Becomes ↓
New Look Alert
```

#### D. Replace Image Placeholder
```typescript
{{IMAGE_PLACEHOLDER}}
// Becomes ↓
https://media.istockphoto.com/... (default image)
// OR user's uploaded image if provided
```

#### E. Render Final SVG
```jsx
<div dangerouslySetInnerHTML={{ __html: processedSVG }} />
```

---

## 📊 Data Mapping

| Template Element | Database Field | Example Value |
|---|---|---|
| `{{AIRDROP_HEADLINE_PLACEHOLDER}}` | `creative.header_text` | "New Look Alert" |
| `{{AIRDROP_SUBHEADLINE_PLACEHOLDER}}` | `creative.description_text` | "Your transformation is ready to view" |
| `{{IMAGE_PLACEHOLDER}}` | `creative.background_image_url` | Default stock image or user upload |
| `--primary` CSS variable | `creative.cta_bg_color` | User's primary brand color |

---

## 🎯 How to Use (User Flow)

### Option 1: Create Campaign from Preset
1. Navigate to **Campaigns** page
2. Click **"Create Campaign"**
3. Select **"AirDrop Reveal"** preset
4. Click **"Generate Campaign"**
5. System creates 1 creative with default content
6. Click creative to customize:
   - Edit headline
   - Edit subheadline
   - Upload custom image
   - Adjust brand color

### Option 2: Use Template Directly
1. Navigate to **Templates** page
2. Find **"AirDrop Style Notification"**
3. Click **"Use Template"**
4. Fill in content fields
5. Preview and download

---

## 🔍 Technical Details

### Placeholder Format
The placeholder system uses a simple naming convention:

```
Element ID → Placeholder Token
───────────────────────────────
'airdrop-headline' → {{AIRDROP_HEADLINE_PLACEHOLDER}}
'airdrop-subheadline' → {{AIRDROP_SUBHEADLINE_PLACEHOLDER}}
'airdrop-main-image' → {{AIRDROP_MAIN_IMAGE_PLACEHOLDER}}
```

**Conversion Logic:**
1. Convert ID to uppercase
2. Replace hyphens with underscores
3. Append `_PLACEHOLDER`
4. Wrap in `{{  }}`

### Why This Approach?
- ✅ **Simple**: No complex regex patterns to debug
- ✅ **Fast**: String replacement is performant
- ✅ **Readable**: Placeholders are obvious in SVG markup
- ✅ **Maintainable**: Easy to add new templates
- ✅ **Backward Compatible**: Legacy templates still work with regex method

---

## 🎨 Customization Options

### Change Default Image
Edit `SVGTemplateRenderer.tsx`:

```typescript
const DEFAULT_IMAGE_URL = 'https://your-custom-image-url.jpg';
```

### Change Default Brand Color
Edit `svgTemplates.ts`:

```typescript
colorVariables: [
  { variable: '--primary', bind: 'cta_bg_color', fallback: '#YOUR_COLOR' },
]
```

### Adjust Text Position
Edit SVG in `svgTemplates.ts`:

```xml
<tspan x="426.27" y="288.318">{{AIRDROP_HEADLINE_PLACEHOLDER}}</tspan>
       ↑         ↑
       x position y position
```

### Change Font Size
Edit SVG text element:

```xml
<text font-size="60" ...>
              ↑
              Adjust this number
```

---

## 🧪 Testing Checklist

- [x] Template appears in Templates page
- [x] Preset appears in Campaign creation flow
- [x] Campaign generates with default content
- [x] Headline replacement works
- [x] Subheadline replacement works
- [x] Default image displays when `background_image_url` is empty
- [x] Custom image replaces placeholder when uploaded
- [x] Brand color applies to background
- [x] SVG maintains 4:5 aspect ratio
- [x] Template scales responsively
- [x] No linter errors

---

## 🚀 Next Steps (Optional Enhancements)

1. **Add More Customization**
   - Editable button text ("Ignore" / "Accept")
   - Font selection
   - Text color override

2. **Image Upload UI**
   - Drag-and-drop image uploader
   - Image cropper for 795×646px size
   - Stock image library integration

3. **Preset Variations**
   - "Before/After Reveal" preset
   - "Client Testimonial" preset
   - "Product Launch" preset

4. **Animation**
   - CSS animations for card entrance
   - Pulsing "Accept" button
   - Image fade-in effect

---

## 📝 Summary

✅ **Implemented a complete AirDrop-style template** with simple placeholder system  
✅ **Added to both frontend and backend** campaign presets  
✅ **Updated SVG renderer** to support placeholder replacement  
✅ **Maintains 4:5 aspect ratio** as specified  
✅ **Includes default image fallback** for empty background_image_url  
✅ **Backward compatible** with existing templates  
✅ **Production ready** - no linter errors

You can now create campaigns using the "AirDrop Reveal" preset! 🎉

