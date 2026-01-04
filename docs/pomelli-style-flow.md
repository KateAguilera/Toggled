# Pomelli-Style Flow Documentation

This document describes the Pomelli UX patterns that we're implementing in our SaaS, based on Google Labs' Pomelli interface.

---

## Overview

Pomelli is a campaign-based creative generation tool that uses Business DNA (brand identity) to drive all content creation. The key principle is: **background images are always clean and separate from text**, with all copy rendered as editable layers.

---

## 1. Home / Campaign Ideas Page

### Layout
- **Large input area** at the top
  - Placeholder text like: "New casino opening in Brazil"
  - Multi-line textarea for campaign ideas
  - "Generate" button to create a new campaign
  - Small disclaimer: "Pomelli can make mistakes, so double-check it."

### Recent Campaigns Section
- Grid layout (2-3 columns)
- Each campaign card shows:
  - Thumbnail preview (from first creative)
  - Campaign title
  - Brief description (1-2 lines)
- Click to open campaign detail view

### Suggestions Based on Business DNA
- Section title: "Suggestions based on Business DNA"
- Grid of 3-6 suggestion tiles
- Each tile shows:
  - Campaign title (e.g., "Brazil: Optimized for Launch")
  - Short description
- Clicking a suggestion generates that campaign automatically

### Behavior
- On page load: fetch recent campaigns + generate suggestions
- Generate button: creates campaign from user prompt, navigates to campaign view
- Suggestion click: generates campaign from pre-defined prompt

---

## 2. Business DNA Page

### Purpose
Central hub for brand identity that drives all generation.

### Layout
Grid of cards, each representing a different aspect of the brand:

#### 1. Brand Name & Website
- Editable text input for brand name
- URL input for website/domain
- Simple card with label and input fields

#### 2. Logo Upload
- "Add a logo" tile
- Click to upload logo image
- Shows logo preview once uploaded
- Remove button to clear logo

#### 3. Fonts
- Font selector card
- Shows current font (e.g., "Inter")
- Dropdown or modal to select from available fonts
- Can add multiple fonts (primary, secondary)

#### 4. Colors
- Color palette card
- Row of color swatches (e.g., 4-6 colors)
- Each swatch shows hex code below
- Click to edit individual colors
- Add/remove color buttons

#### 5. Tagline
- Text input card
- Single line input
- Example: "We are PRO in everything we do."

#### 6. Brand Values
- Pill/badge display
- Shows values as tags (e.g., "Persistence", "Respect", "Ownership")
- Add/remove values
- Click to edit individual values

#### 7. Brand Images Library (FIRST-CLASS)
- **Large card** (takes more space than others)
- Grid display of uploaded images (3-4 columns)
- Each image:
  - Square aspect ratio thumbnail
  - Remove button (X) in corner
- "Upload images" button/tile at end of grid
- Multiple images can be uploaded
- These images can be:
  - Used directly as creative backgrounds
  - Referenced for style in AI generation
  - Shown in "Brand Library" tab when editing creatives

### Bottom Actions
- "Reset Business DNA" button (destructive action, with confirmation)

### Behavior
- All fields auto-save on blur/change
- Changes immediately affect new generations
- Existing campaigns/creatives are not retroactively changed

---

## 3. Campaign View

### Header
- Back button: "← Campaigns" (returns to home)
- Campaign title (editable inline)
- Campaign description (editable inline)

### Creatives Grid
- 2x2 grid layout (or 2-3 columns depending on screen size)
- Each creative card shows:
  - **Background image** (fills card)
  - **Text overlay preview:**
    - Header text (if visible)
    - Description text (if visible)
    - CTA button (if visible)
  - **Badge** in top-right corner showing layout type and aspect ratio
    - Example: "Story 9:16", "Feed 4:5", "Square 1:1"
  - **Menu button** (three dots) in top-left corner (visible on hover)

### Creative Card Menu
Clicking the three-dot menu shows:
- **Duplicate**: Creates a copy of the creative
- **Download**: Opens submenu with size options
  - Story (9:16)
  - Feed (4:5)
  - Square (1:1)
  - Hero (16:9)
- **Delete**: Removes the creative (with confirmation)

### Bottom Actions
- "+ Add Creative" button to manually add a new creative to the campaign

### Behavior
- Click on a creative card (not menu) → opens creative editor
- Creatives can be reordered (future enhancement)
- Grid is responsive (adjusts columns based on screen width)

---

## 4. Creative Editor

### Layout
Split-screen interface:
- **Left pane** (2/5 width): Preview and actions
- **Right pane** (3/5 width): Editing controls

---

### Left Pane: Preview

#### Header
- Back button: "← Campaign: [Campaign Title]"
- Version history indicator: "Version History 1/1" (for future versioning)

#### Live Preview
- Large preview container
- Aspect ratio matches creative's aspect_ratio setting
- Shows:
  - Background image
  - Header text (if show_header = true)
  - Description text (if show_description = true)
  - CTA button (if show_cta = true)
  - Logo (from Brand DNA, positioned in corner)
- **Real-time updates** as user edits in right pane

#### Actions
- "Fix layout" button (optional - auto-adjusts text positioning)
- "Download" button with size options

---

### Right Pane: Editor

Accordion-style panels (only one open at a time):

#### 1. Image Panel

**Accordion Header**: "Image"

**Content**:
- Preview of current background image
- "Edit image" button → opens image modal (see below)

#### 2. Header Panel

**Accordion Header**: "Header" + Eye icon (visibility toggle)

**Content**:
- Textarea for header text
- "Generate alternatives" button
  - Calls backend to suggest 3-5 alternative headers
  - Shows as clickable options
  - Click to replace current header
- **Style controls:**
  - Font dropdown (limited to Brand DNA fonts)
  - Color picker (limited to Brand DNA color palette)
  - Font size slider (24-96px)
  - Line height slider (optional)

**Behavior**:
- Eye icon toggles show_header (persists to database)
- When hidden, textarea is disabled
- Text still saved, just not rendered in preview/download

#### 3. Description Panel

**Accordion Header**: "Description" + Eye icon

**Content**:
- Multiline textarea for description text
- "Rewrite" or "Generate alternatives" button
- **Style controls:**
  - Font dropdown (Brand DNA fonts)
  - Color picker (Brand DNA palette)
  - Font size slider (16-48px)

**Behavior**:
- Same visibility toggle logic as header

#### 4. Call To Action Panel

**Accordion Header**: "Call To Action" + Eye icon

**Content**:
- Text input for CTA text (short, 2-4 words)
- "Generate CTA" button
  - Suggests CTAs like "Shop Now", "Learn More", "Get Started"
- **Style controls:**
  - Text color picker
  - Background color picker
  - Font size slider (14-24px)
  - Border radius slider (optional)

**Behavior**:
- Same visibility toggle logic

---

### Image Modal

Opened when clicking "Edit image" in the Image panel.

#### Tab 1: Brand Library

**Purpose**: Select existing images

**Content**:
- **Brand Images section**
  - Title: "Brand Images"
  - Grid of images from Brand DNA (4 columns)
  - Click any image to select as background
- **Previously Used section** (if any exist)
  - Title: "Previously Used"
  - Grid of backgrounds used in other creatives in this campaign
  - Click to reuse

**Behavior**:
- Selecting an image:
  - Updates creative.background_image_url
  - Sets creative.background_source = 'brand_library'
  - Closes modal
  - Preview updates immediately

#### Tab 2: Generate Image

**Purpose**: Create new AI backgrounds

**Content**:
- Textarea for prompt
  - Placeholder: "Describe the background you want..."
  - Example: "An abstract digital rendering of a casino in vibrant colors"
- "Generate" button
- **Results area** (after generation):
  - Grid of 3 AI-generated variants (thumbnails)
  - Click any variant to select

**Behavior**:
- Generate button:
  - Calls backend with prompt
  - Uses Brand DNA (colors, style) in generation
  - **Generates 3 variants** using Phase 2 clean pipeline
  - Shows loading state
- Selecting a variant:
  - Updates creative.background_image_url
  - Sets creative.background_source = 'ai_generated'
  - Stores all 3 variants in creative.background_variants
  - Closes modal
  - Preview updates immediately

---

## 5. Key Behaviors & Principles

### Background Images
- **Never contain text, logos, or UI elements**
- Always clean illustrations or photos
- Generated using Phase 2 clean image pipeline
- Can be:
  - Brand library images (used directly)
  - AI-generated backgrounds (from prompts)

### Text Layers
- **Always editable** and stored separately in database
- Rendered on top of background in templates
- Visibility can be toggled on/off
- Styling controlled by Brand DNA (fonts, colors)

### Brand DNA Integration
- **Drives all generation:**
  - Copy generation uses brand voice, values, tagline
  - Image generation uses brand colors, style
  - Templates use brand fonts, color palette
- Changes to Brand DNA affect new generations only
- Existing content is not retroactively changed

### Layout-Aware Copy
- Generated copy is constrained by layout type
- Story (9:16): Short, punchy text
- Feed (4:5): Balanced text
- Square (1:1): Centered, moderate length
- Hero (16:9): Can be longer, more descriptive
- **Goal**: Copy always fits cleanly in templates without truncation

### Aspect Ratio Switching
- **MVP approach**: Duplicate creative, then change aspect ratio in editor
- Alternative: Menu option to "Change aspect ratio" (creates new creative)
- Changing aspect ratio may require regenerating copy to fit new layout

### Previous Backgrounds
- **No separate table needed**
- Query creatives table for distinct background_image_url values
- Show in "Previously Used" section of Brand Library tab
- Scoped to current campaign (or workspace, depending on UX preference)

---

## 6. Data Flow Summary

### Campaign Generation Flow
1. User enters prompt or clicks suggestion
2. Backend generates campaign structure:
   - Campaign title and description
   - 4-6 creative concepts with different layouts
3. For each creative:
   - Decide: use brand image (40%) or generate AI (60%)
   - Generate layout-aware copy (header, description, CTA)
   - Set colors/fonts from Brand DNA
4. Save campaign + creatives to database
5. Navigate to campaign view

### Creative Editing Flow
1. User opens creative editor
2. Frontend loads creative + campaign + Brand DNA
3. User edits text/image/styling in right pane
4. Changes auto-save to database (debounced)
5. Preview updates in real-time
6. Download renders final image with all layers

### Download Flow
1. User clicks download, selects size
2. Frontend creates temporary container
3. Renders CreativePreview component at target dimensions
4. Uses html2canvas to capture as image
5. Downloads PNG file
6. Cleans up temporary container

---

## 7. Templates

### Layout Types
- **Story** (9:16): Vertical, mobile-first
- **Feed** (4:5): Instagram feed format
- **Square** (1:1): Universal format
- **Hero** (16:9): Wide banner format

### Template Structure
Each template defines:
- Text positioning (header, description, CTA)
- Text alignment (left, center, right)
- Padding and spacing
- Logo placement
- Responsive behavior

### Template Rendering
- Background image: `object-cover` fill
- Text layers: Positioned absolutely or with flexbox
- Logo: Fixed position (e.g., bottom-right)
- All styling from creative record (colors, fonts, sizes)

---

## 8. Future Enhancements (Not in MVP)

- Version history (save multiple versions of a creative)
- "Fix layout" button (auto-adjust text positioning)
- Collaboration (multiple users editing)
- Comments/feedback on creatives
- A/B testing variants
- Analytics (which creatives perform best)
- More layout types (carousel, reel, etc.)
- Animation support
- Video backgrounds

---

## Conclusion

This Pomelli-style flow creates a clean, intuitive experience for generating brand-consistent marketing creatives. The key innovation is **separating background generation from text rendering**, giving users full control over both while maintaining brand consistency through Business DNA.




