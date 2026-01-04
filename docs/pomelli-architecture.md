# Pomelli-Style Architecture Documentation

This document outlines the technical architecture for implementing the Pomelli-style UX in our SaaS.

---

## Overview

The architecture is built on:
- **Supabase** for database, auth, and storage
- **Edge Functions** (Deno) for serverless backend logic
- **React + TypeScript** for frontend
- **Phase 1-2 clean image pipeline** for background generation
- **Client-side rendering** (html2canvas) for downloads

---

## Data Models

### 1. BrandDNA (Enhanced `brand_settings` table)

The central source of truth for brand identity.

```sql
-- Existing fields
id UUID PRIMARY KEY
workspace_id UUID REFERENCES workspaces(id)
brand_name TEXT
logo_url TEXT
colour_palette JSONB  -- array of hex codes, e.g., ["#3D1D69", "#5F32A3", "#45A65B"]
tone_of_voice TEXT
audience TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ

-- New fields for Pomelli
domain TEXT                    -- e.g., "arrise.com"
fonts JSONB DEFAULT '["Inter"]'::jsonb  -- array of font names
tagline TEXT                   -- e.g., "We are PRO in everything we do."
brand_values JSONB DEFAULT '[]'::jsonb  -- array of strings, e.g., ["Persistence", "Respect"]
brand_images JSONB DEFAULT '[]'::jsonb  -- array of image URLs (FIRST-CLASS)
```

**Key Points:**
- `brand_images` is first-class: images can be used directly as backgrounds
- `fonts` array allows multiple fonts (primary, secondary, etc.)
- `brand_values` are used in copy generation prompts
- All fields drive generation (copy, images, templates)

---

### 2. Campaign (New `campaigns` table)

A campaign is a collection of related creatives.

```sql
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,              -- e.g., "Brazil: Optimized for Launch"
  description TEXT,                 -- 1-2 sentence description
  prompt TEXT NOT NULL,             -- original user input, e.g., "New casino opening in Brazil"
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_campaigns_workspace ON campaigns(workspace_id, created_at DESC);
```

**Relationships:**
- One workspace has many campaigns
- One campaign has many creatives

**Usage:**
- User creates campaign from home page input or suggestion
- Backend generates campaign structure + initial creatives
- User can add more creatives manually

---

### 3. Creative (New `creatives` table)

A creative is a single marketing asset (image + text layers).

```sql
CREATE TABLE creatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  
  -- Layout
  layout_type TEXT NOT NULL DEFAULT 'square',  -- 'story', 'feed', 'square', 'hero'
  aspect_ratio TEXT NOT NULL DEFAULT '1:1',    -- '9:16', '4:5', '1:1', '16:9'
  
  -- Background
  background_image_url TEXT,                   -- current background image URL
  background_source TEXT DEFAULT 'ai_generated',  -- 'brand_library' or 'ai_generated'
  background_variants JSONB DEFAULT '[]'::jsonb,  -- array of 3 variant URLs (if AI generated)
  
  -- Text content
  header_text TEXT,
  description_text TEXT,
  cta_text TEXT,
  
  -- Visibility toggles (persist to database)
  show_header BOOLEAN DEFAULT TRUE,
  show_description BOOLEAN DEFAULT TRUE,
  show_cta BOOLEAN DEFAULT TRUE,
  
  -- Styling
  font_family TEXT DEFAULT 'Inter',
  header_color TEXT DEFAULT '#FFFFFF',         -- hex color
  header_font_size INTEGER DEFAULT 48,
  description_color TEXT DEFAULT '#FFFFFF',
  description_font_size INTEGER DEFAULT 24,
  cta_text_color TEXT DEFAULT '#FFFFFF',
  cta_bg_color TEXT DEFAULT '#000000',
  cta_font_size INTEGER DEFAULT 18,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_creatives_campaign ON creatives(campaign_id, created_at DESC);
```

**Key Points:**
- `background_source` tracks whether image is from brand library or AI
- `background_variants` stores all 3 AI-generated options (user can switch)
- Visibility toggles (`show_*`) persist to database
- All styling fields are stored (fonts, colors, sizes)
- No complex `layout_config` JSON - keep it simple

**Relationships:**
- One campaign has many creatives
- Creatives are deleted when campaign is deleted (CASCADE)

---

### 4. Previous Backgrounds (Query-Based, No Table)

**How it works:**
- Query `creatives` table for distinct `background_image_url` values
- Scope: current campaign (or workspace, depending on UX)
- Show in "Previously Used" section of Brand Library tab

**Example query:**
```sql
SELECT DISTINCT background_image_url
FROM creatives
WHERE campaign_id = $1
  AND background_image_url IS NOT NULL
  AND id != $2  -- exclude current creative
ORDER BY created_at DESC;
```

**Benefits:**
- No additional table to maintain
- Automatically includes all backgrounds used
- Simple to implement

---

## API / Edge Functions

### 1. `generate-campaign`

**Purpose:** Generate a complete campaign from a user prompt.

**Endpoint:** `POST /functions/v1/generate-campaign`

**Input:**
```typescript
{
  workspaceId: string;
  prompt: string;  // e.g., "New casino opening in Brazil"
}
```

**Process:**
1. Fetch Brand DNA for workspace
2. Generate visual style summary (Phase 1 utility)
3. Call GPT-4o to generate campaign structure:
   - Campaign title and description
   - 4-6 creative concepts (different angles, layouts)
4. For each creative concept:
   - **Background strategy:**
     - If `brand_images.length > 0` and `Math.random() < 0.4`:
       - Use random brand library image
       - Set `background_source = 'brand_library'`
     - Else:
       - Generate AI background (Phase 2 clean pipeline)
       - Generate 3 variants
       - Set `background_source = 'ai_generated'`
   - **Generate layout-aware copy:**
     - Include layout_type and aspect_ratio in prompt
     - Enforce character/word limits (see constraints below)
     - Return { header, description, cta }
   - Set colors/fonts from Brand DNA
5. Insert campaign record
6. Insert all creative records
7. Return complete campaign with creatives

**Output:**
```typescript
{
  campaign: {
    id: string;
    title: string;
    description: string;
    prompt: string;
  };
  creatives: Array<{
    id: string;
    layout_type: string;
    aspect_ratio: string;
    background_image_url: string;
    background_source: string;
    background_variants: string[];
    header_text: string;
    description_text: string;
    cta_text: string;
    // ... styling fields
  }>;
}
```

**Copy Generation Constraints:**
```typescript
const COPY_CONSTRAINTS = {
  story: {
    header: { maxChars: 40, guidance: '1-2 short impactful words' },
    description: { maxChars: 100, guidance: '1-2 short lines' },
    cta: { maxWords: 3 }
  },
  feed: {
    header: { maxChars: 50, guidance: 'Punchy, attention-grabbing' },
    description: { maxChars: 120, guidance: '2-3 short lines' },
    cta: { maxWords: 3 }
  },
  square: {
    header: { maxChars: 60, guidance: 'Balanced, centered' },
    description: { maxChars: 140, guidance: '2-3 lines' },
    cta: { maxWords: 4 }
  },
  hero: {
    header: { maxChars: 80, guidance: 'Can be longer' },
    description: { maxChars: 160, guidance: '2-4 lines' },
    cta: { maxWords: 4 }
  }
};
```

**Reuses:**
- `generateVisualStyleSummary()` from Phase 1
- `transformPromptToScene()` from Phase 1
- `buildCleanImagePrompt()` from Phase 1
- `generateMultipleVariants()` from Phase 1

---

### 2. `suggest-campaigns`

**Purpose:** Generate campaign suggestions based on Brand DNA.

**Endpoint:** `POST /functions/v1/suggest-campaigns`

**Input:**
```typescript
{
  workspaceId: string;
}
```

**Process:**
1. Fetch Brand DNA
2. Call GPT-4o with prompt:
   ```
   Based on this business, suggest 3-6 marketing campaign ideas:
   
   Brand: [brand_name]
   Domain: [domain]
   Tagline: [tagline]
   Values: [brand_values]
   Audience: [audience]
   Tone: [tone_of_voice]
   
   For each campaign, provide:
   - Title (short, catchy)
   - Description (1-2 sentences)
   - Suggested prompt (what user would type to generate this)
   
   Return JSON array: [{ title, description, suggestedPrompt }]
   ```

**Output:**
```typescript
{
  suggestions: Array<{
    title: string;           // e.g., "Brazil: Optimized for Launch"
    description: string;     // e.g., "Promote compliant expansion into Brazilian market"
    suggestedPrompt: string; // e.g., "Casino launch campaign for Brazil market"
  }>;
}
```

**Usage:**
- Called on home page load
- User clicks suggestion → calls `generate-campaign` with `suggestedPrompt`

---

### 3. `regenerate-creative-background`

**Purpose:** Generate new background options for a creative.

**Endpoint:** `POST /functions/v1/regenerate-creative-background`

**Input:**
```typescript
{
  creativeId: string;
  mode: 'ai' | 'brand_library';
  prompt?: string;  // required if mode = 'ai'
}
```

**Process:**

**If mode = 'brand_library':**
1. Fetch creative, campaign, Brand DNA
2. Query for previously used backgrounds in campaign
3. Return:
   ```typescript
   {
     brandImages: string[];        // from Brand DNA
     previousBackgrounds: string[]; // from other creatives
   }
   ```

**If mode = 'ai':**
1. Fetch creative, campaign, Brand DNA
2. Generate visual style summary
3. Transform prompt to scene
4. Build clean image prompt (Phase 2)
5. Generate 3 variants
6. Return:
   ```typescript
   {
     variants: string[];  // array of 3 image URLs
   }
   ```

**Output:**
```typescript
{
  brandImages?: string[];
  previousBackgrounds?: string[];
  variants?: string[];
}
```

**Usage:**
- Called from image modal in creative editor
- User selects an image → frontend updates creative record

---

### 4. `generate-header-alternatives`

**Purpose:** Generate alternative header text options.

**Endpoint:** `POST /functions/v1/generate-header-alternatives`

**Input:**
```typescript
{
  creativeId: string;
  count?: number;  // default 3
}
```

**Process:**
1. Fetch creative, campaign, Brand DNA
2. Get layout constraints for creative.layout_type
3. Call GPT-4o with prompt:
   ```
   Generate [count] alternative headers for this creative:
   
   Campaign: [campaign.prompt]
   Current header: [creative.header_text]
   Layout: [creative.layout_type] ([creative.aspect_ratio])
   Brand: [brandDNA.brand_name]
   Tone: [brandDNA.tone_of_voice]
   
   CONSTRAINTS:
   - [layout-specific guidance]
   - Max [maxChars] characters
   
   Return JSON array: ["Header 1", "Header 2", "Header 3"]
   ```

**Output:**
```typescript
{
  alternatives: string[];  // array of 3-5 header options
}
```

**Usage:**
- Called from header panel in creative editor
- User clicks an alternative → replaces current header

---

### 5. `generate-description-alternatives`

**Purpose:** Generate alternative description text options.

**Endpoint:** `POST /functions/v1/generate-description-alternatives`

**Input/Output:** Same pattern as `generate-header-alternatives`

---

### 6. `generate-cta-options`

**Purpose:** Generate CTA button text options.

**Endpoint:** `POST /functions/v1/generate-cta-options`

**Input:**
```typescript
{
  creativeId: string;
  count?: number;  // default 5
}
```

**Process:**
1. Fetch creative, campaign, Brand DNA
2. Call GPT-4o with prompt:
   ```
   Generate [count] CTA options for this creative:
   
   Campaign: [campaign.prompt]
   Header: [creative.header_text]
   Description: [creative.description_text]
   
   CONSTRAINTS:
   - 2-4 words maximum
   - Action-oriented
   
   Examples: Shop Now, Learn More, Get Started, Join Today
   
   Return JSON array: ["CTA 1", "CTA 2", ...]
   ```

**Output:**
```typescript
{
  options: string[];  // array of 5 CTA options
}
```

---

## Frontend Architecture

### Pages

#### 1. Home Page (`src/pages/Home.tsx`)

**Components:**
- Campaign input card (large textarea + generate button)
- Recent campaigns grid
- Suggestions grid

**State:**
- `prompt: string`
- `campaigns: Campaign[]`
- `suggestions: Suggestion[]`
- `generating: boolean`

**Actions:**
- `handleGenerate()`: Call `generate-campaign`, navigate to campaign view
- `handleGenerateSuggestion(suggestion)`: Call `generate-campaign` with suggestion prompt

---

#### 2. Business DNA Page (`src/pages/BrandDNA.tsx`)

**Enhancement:** Add brand images library card

**Components:**
- Existing cards (name, logo, fonts, colors, tagline, values)
- New: Brand images grid with upload

**State:**
- `brandSettings: BrandDNA`
- `uploading: boolean`

**Actions:**
- `uploadBrandImages()`: Upload to Supabase Storage, add URLs to `brand_images` array
- `removeBrandImage(url)`: Remove from `brand_images` array
- Auto-save on change (debounced)

---

#### 3. Campaign Detail Page (`src/pages/CampaignDetail.tsx`)

**Components:**
- Campaign header (title, description - editable)
- Creatives grid (2x2 layout)
- Creative card menu (duplicate, download, delete)

**State:**
- `campaign: Campaign`
- `creatives: Creative[]`

**Actions:**
- `duplicateCreative(id)`: Copy creative record with new ID
- `downloadCreative(id, size)`: Trigger client-side render + download
- `deleteCreative(id)`: Delete from database
- `addCreative()`: Create blank creative in campaign

---

#### 4. Creative Editor Page (`src/pages/CreativeEditor.tsx`)

**Layout:**
- Left pane: Preview + actions
- Right pane: Accordion editor

**Components:**
- `CreativePreview` (live preview)
- `DownloadButton` (with size options)
- Accordion panels:
  - Image panel
  - Header panel (with visibility toggle)
  - Description panel (with visibility toggle)
  - CTA panel (with visibility toggle)
- Image modal (with tabs)

**State:**
- `creative: Creative`
- `campaign: Campaign`
- `brandDNA: BrandDNA`
- `imageModalOpen: boolean`
- `variants: string[]`
- `previousBackgrounds: string[]`

**Actions:**
- `updateCreative(field, value)`: Update database (debounced)
- `toggleHeaderVisibility()`: Update `show_header` in database
- `generateHeaderAlternatives()`: Call backend, show options
- `selectBackground(url, source)`: Update background in database
- `handleGenerateBackground()`: Call `regenerate-creative-background` in AI mode

---

### Components

#### `CreativePreview.tsx`

**Purpose:** Render creative with all layers (background + text + logo)

**Props:**
```typescript
interface CreativePreviewProps {
  creative: Creative;
  brandDNA: BrandDNA;
}
```

**Rendering:**
- Background image (object-cover)
- Text layers (positioned with flexbox or absolute)
- Logo (bottom-right corner)
- Respects visibility toggles (`show_header`, etc.)
- Uses styling from creative record (colors, fonts, sizes)

**Usage:**
- In creative editor (live preview)
- In download function (rendered off-screen)

---

#### `DownloadButton.tsx`

**Purpose:** Client-side rendering and download

**Process:**
1. Create temporary off-screen container
2. Set dimensions based on selected aspect ratio
3. Render `<CreativePreview>` into container
4. Use `html2canvas` to capture as image
5. Download as PNG
6. Clean up container

**Dimensions:**
```typescript
const DIMENSIONS = {
  '9:16': { width: 1080, height: 1920 },
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
  '16:9': { width: 1920, height: 1080 }
};
```

**Dependencies:**
- `html2canvas` library
- `react-dom/client` (for off-screen rendering)

---

## Database Policies (Row Level Security)

### Campaigns

```sql
CREATE POLICY "Workspace owners can manage campaigns"
  ON campaigns FOR ALL
  USING (workspace_id IN (
    SELECT id FROM workspaces WHERE owner_id = auth.uid()
  ));
```

### Creatives

```sql
CREATE POLICY "Workspace owners can manage creatives"
  ON creatives FOR ALL
  USING (campaign_id IN (
    SELECT id FROM campaigns WHERE workspace_id IN (
      SELECT id FROM workspaces WHERE owner_id = auth.uid()
    )
  ));
```

**Key Points:**
- Creatives inherit access control from campaigns
- Only workspace owner can view/edit campaigns and creatives
- Future: Add team member access

---

## Integration with Existing System

### Reuse Phase 1-2 Utilities

**From `supabase/functions/_shared/brand-style-utils.ts`:**
- `generateVisualStyleSummary(brandSettings)`: Creates style summary from Brand DNA
- `transformPromptToScene(prompt)`: Converts marketing prompt to visual scene
- `buildCleanImagePrompt(options)`: Builds prompt for clean backgrounds only

**From `supabase/functions/_shared/flux-image-utils.ts`:**
- `generateMultipleVariants(options)`: Generates 3 image variants with different seeds
- `uploadVariantsToStorage(variants)`: Uploads images to Supabase Storage

**Key Principle:**
- All image generation uses Phase 2 clean pipeline
- **No text, logos, or UI elements in generated images**
- Negative prompts strictly forbid text/typography

---

### Keep Old Content Lab Working

**Strategy:**
- Pomelli flow is entirely separate (new pages, new tables)
- Old Content Lab continues to use `generated_content` table
- No breaking changes to existing functionality
- Users can access both flows
- Future: Gradually migrate users to Pomelli flow

---

## Technology Stack

### Backend
- **Supabase Edge Functions** (Deno runtime)
- **PostgreSQL** (Supabase database)
- **Replicate API** (Flux.1 Pro for image generation)
- **OpenAI API** (GPT-4o for copy generation)

### Frontend
- **React 18** with TypeScript
- **Vite** (build tool)
- **Tailwind CSS** (styling)
- **Shadcn UI** (component library)
- **html2canvas** (client-side rendering)
- **Supabase JS Client** (database, auth, storage)

### Storage
- **Supabase Storage** for images (backgrounds, logos, brand images)
- Organized in buckets: `creative-images`, `brand-assets`

---

## Deployment Considerations

### Edge Functions
- Deploy all new functions: `generate-campaign`, `suggest-campaigns`, `regenerate-creative-background`, `generate-header-alternatives`, `generate-description-alternatives`, `generate-cta-options`
- Set environment variables: `OPENAI_API_KEY`, `REPLICATE_API_KEY`
- Test each function independently before frontend integration

### Database Migrations
- Run migrations in order:
  1. Create `campaigns` table
  2. Create `creatives` table
  3. Enhance `brand_settings` table
- Test RLS policies
- Verify indexes are created

### Frontend
- Add new routes: `/home`, `/campaigns/:id`, `/creatives/:id`
- Update navigation to include Pomelli flow
- Test responsive layouts
- Verify image uploads work

---

## Performance Considerations

### Image Generation
- Generating 4-6 creatives with 3 variants each = 12-18 images
- Use parallel generation where possible
- Show loading states
- Consider: Generate first 2 creatives immediately, rest in background

### Database Queries
- Use indexes on `workspace_id`, `campaign_id`, `created_at`
- Limit results (e.g., 20 recent campaigns)
- Use pagination for large lists

### Client-Side Rendering
- html2canvas can be slow for large images
- Show loading indicator during download
- Consider: Pre-render common sizes in background

---

## Testing Strategy

### Backend
- Unit tests for each edge function
- Test with real Brand DNA data
- Verify image generation produces clean backgrounds
- Test copy generation constraints (character limits)

### Frontend
- Component tests for CreativePreview, DownloadButton
- Integration tests for full flow (create campaign → edit creative → download)
- Test visibility toggles persist correctly
- Test image modal tabs work

### End-to-End
- Create campaign from prompt
- Edit creative (change text, background, styling)
- Toggle visibility
- Download in multiple sizes
- Verify downloaded image matches preview

---

## Future Enhancements (Not in MVP)

### Backend
- Version history for creatives
- Batch operations (duplicate multiple creatives)
- Analytics (track which creatives are downloaded most)
- A/B testing support

### Frontend
- Drag-and-drop text positioning
- More template options
- Animation support
- Collaboration features (comments, sharing)

### Infrastructure
- CDN for faster image loading
- Image optimization (WebP, compression)
- Background job queue for long-running generations

---

## Summary

This architecture provides a clean, scalable foundation for the Pomelli-style UX. Key principles:

1. **Separation of concerns**: Background images are always clean, text is always editable
2. **Brand DNA drives everything**: All generation uses brand identity
3. **Layout-aware copy**: Text is constrained to fit templates
4. **Client-side rendering**: Fast, flexible downloads
5. **Reuse existing utilities**: Phase 1-2 clean pipeline for images
6. **Simple data model**: No over-engineering, just what's needed

The MVP focuses on core functionality without over-building. Future enhancements can be added incrementally as needed.




