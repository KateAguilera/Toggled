# Functional Specification vs Current Implementation - Gap Analysis

## Functional Specification Requirements

### 1. Brand DNA Structure
**Required Fields:**
- ✅ brand name
- ✅ brand voice and tone
- ✅ brand colours
- ❌ brand personality (MISSING)
- ❌ sample brand copy examples (optional) (MISSING)
- ✅ sample brand images or preferred styles (partially - images exist, but no "preferred styles" field)

### 2. Brand DNA Storage
**Required:** Store in central place (React context, global state, or Supabase)

**Current State:**
- ❌ Stored in Supabase but NOT in React context
- ❌ Each component fetches independently
- ❌ No centralized state management
- ❌ No real-time updates when Brand DNA changes

### 3. Generation Feature Requirements
**Required:** Every generation feature should read from stored Brand DNA

**Current State:**
- ❌ Each component fetches Brand DNA separately
- ❌ Some components fetch from `brand_assets` and `brand_voice` tables
- ❌ Some components pass brandId and let backend fetch
- ❌ Inconsistent data access patterns

### 4. Unified Request Format
**Required:** Combine Brand DNA + user prompt + template/content type → send unified request

**Current State:**
- ❌ Each edge function has different parameter structure:
  - `generate-brand-post`: `{ mode, brandId, userId, workspaceId, contentPrompt }`
  - `generate-content`: `{ contentRequestId, brandId, requestText, contentType, userId }`
  - `generate-post-suggestions`: `{ workspace_id }`
  - `render-template`: `{ layout, logoUrl, mainImageUrl, ..., useAI, contentPrompt }`
  - `enhance-video`: `{ videoContentId, brandId, requestText, userId }`
- ❌ No unified request format
- ❌ Brand DNA is fetched separately in each function

### 5. Generate Button Logic
**Required:**
- Disabled when required fields are empty
- Enabled once Brand DNA + prompt are provided
- Visually loading while AI call is happening
- Trigger unified AI generation function

**Current State:**
- ❌ Inconsistent validation:
  - `Create.tsx`: `disabled={loading || !selectedBrandId || (mode === 'ai' && !contentPrompt.trim()) || (mode === 'manual' && (!manualImage || !headline.trim()))}`
  - `BrandDNA.tsx`: `disabled={aiLoading || !websiteUrl}` (BROKEN - doesn't check brandDescription)
  - `VisualTemplateEditor.tsx`: `disabled={mode === "ai" && !contentPrompt.trim()}`
  - `Dashboard.tsx`: `disabled={loadingSuggestions}` (no prompt validation)
- ❌ No check for Brand DNA existence
- ❌ Different loading state management
- ❌ No reusable button component

### 6. AI Generation Function
**Required:**
- Take Brand DNA + user input
- Format them into structured request
- Send request to API
- Handle success or fail cleanly
- Return generated text or image for display

**Current State:**
- ❌ No unified AI generation function
- ❌ Each component calls edge functions directly
- ❌ Inconsistent error handling:
  - Some use `toast.error(error.message)`
  - Some use `toast({ title: "Error", description: error.message, variant: "destructive" })`
  - Some just log to console
- ❌ Inconsistent response handling
- ❌ No standardized return format

### 7. Consistent Workflow
**Required:**
- One reusable AI request handler
- Consistent error handling
- Consistent naming
- Consistent state updates

**Current State:**
- ❌ No reusable handler
- ❌ Inconsistent error handling (see above)
- ❌ Inconsistent naming:
  - `contentPrompt` vs `requestText` vs `prompt`
  - `brandId` vs `workspaceId` vs `workspace_id`
  - `mode` vs `type` vs `contentType`
- ❌ Inconsistent state updates:
  - Some use `setLoading(true/false)`
  - Some use `setAiLoading(true/false)`
  - Some use `setLoadingSuggestions(true/false)`
  - Some use `setProcessing(true/false)`

---

## Exact Refactoring Requirements

### 🔴 CRITICAL: Missing Database Fields

**File:** `supabase/migrations/[timestamp]_add_brand_dna_fields.sql` (NEW)

**Required Changes:**
```sql
ALTER TABLE brand_voice 
ADD COLUMN personality TEXT,
ADD COLUMN copy_examples JSONB DEFAULT '[]'::jsonb,
ADD COLUMN style_preferences JSONB DEFAULT '[]'::jsonb;
```

**Why:** Functional spec requires personality, copy examples, and style preferences fields.

---

### 🔴 CRITICAL: Create Brand DNA Context

**File:** `src/contexts/BrandDNAContext.tsx` (NEW - MUST CREATE)

**Required Functionality:**
1. Fetch Brand DNA from Supabase (`brand_assets` + `brand_voice` tables)
2. Combine into unified Brand DNA object
3. Cache in React context
4. Auto-load when workspace changes
5. Provide `useBrandDNA()` hook
6. Auto-refresh when Brand DNA is updated

**Why:** Functional spec requires centralized storage that all components can read from.

**Current Gap:**
- No context exists
- Each component fetches independently
- No centralized state

---

### 🔴 CRITICAL: Create Unified AI Generation Service

**File:** `src/services/aiGeneration.ts` (NEW - MUST CREATE)

**Required Functionality:**
1. Accept unified request: `{ brandDNA, prompt, type, templateId?, contentType?, additionalContext? }`
2. Format request based on generation type
3. Route to appropriate edge function
4. Handle errors consistently
5. Return standardized response: `{ success, data?, error?, contentId? }`
6. Implement retry logic
7. Implement timeout handling

**Why:** Functional spec requires "one unified request" and "one reusable AI request handler".

**Current Gap:**
- No unified service exists
- Each component calls edge functions directly
- Different parameter structures
- Inconsistent error handling

---

### 🔴 CRITICAL: Create Unified AI Generation Hook

**File:** `src/hooks/useAIGeneration.ts` (NEW - MUST CREATE)

**Required Functionality:**
1. Auto-load Brand DNA from context
2. Manage loading state consistently
3. Call unified AI generation service
4. Handle errors consistently
5. Trigger success/error callbacks
6. Provide `generate(prompt, additionalContext?)` function

**Why:** Functional spec requires consistent state management and unified workflow.

**Current Gap:**
- No hook exists
- Each component manages state differently
- Inconsistent loading/error states

---

### 🔴 CRITICAL: Create Unified Generate Button Component

**File:** `src/components/GenerateButton.tsx` (NEW - MUST CREATE)

**Required Functionality:**
1. Check if Brand DNA exists (from context)
2. Check if prompt is provided
3. Disable button when requirements not met
4. Show loading state during generation
5. Call unified AI generation function
6. Consistent styling and behavior

**Why:** Functional spec requires consistent button logic: "disabled when required fields empty, enabled once Brand DNA + prompt provided".

**Current Gap:**
- No reusable button component
- Inconsistent validation logic
- Different loading state implementations

---

### 🟡 HIGH PRIORITY: Refactor All Frontend Components

#### 1. `src/pages/Create.tsx`
**Current Issues:**
- Fetches Brand DNA locally (lines 89-116)
- Calls edge function directly (line 226)
- Complex validation logic (line 567-571)
- Inconsistent error handling (line 242)

**Required Changes:**
- ❌ Remove local Brand DNA fetching (`loadBrandData` function)
- ❌ Remove local `brandAssets` and `brandVoice` state
- ✅ Use `useBrandDNA()` hook
- ✅ Use `useAIGeneration({ type: 'content' })` hook
- ✅ Use `<GenerateButton />` component
- ✅ Simplify validation to just check prompt

**Lines to Modify:**
- Remove: 89-116 (loadBrandData function)
- Remove: 45-46 (brandAssets, brandVoice state)
- Replace: 211-246 (handleAISubmit function)
- Replace: 567-587 (button and validation)

---

#### 2. `src/pages/BrandDNA.tsx`
**Current Issues:**
- Fetches Brand DNA locally (lines 57-118)
- Broken button validation (line 370 - only checks websiteUrl)
- No personality field input
- No copy examples input
- No style preferences input

**Required Changes:**
- ❌ Remove local state management (lines 19-34)
- ✅ Use `useBrandDNA()` hook
- ✅ Update context when saving (line 188-199)
- ✅ Fix button validation to check both websiteUrl AND brandDescription
- ✅ Add personality input field
- ✅ Add copy examples input field
- ✅ Add style preferences input field

**Lines to Modify:**
- Remove: 19-34 (local state)
- Remove: 57-118 (loadExistingData function)
- Replace: 120-224 (handleManualSave - update to use context)
- Replace: 226-303 (handleAISetup - update to use context)
- Replace: 370 (button validation)
- Add: New input fields for personality, copyExamples, stylePreferences

---

#### 3. `src/pages/Dashboard.tsx`
**Current Issues:**
- Calls edge function directly (line 121)
- No Brand DNA validation
- No prompt validation for button

**Required Changes:**
- ✅ Use `useAIGeneration({ type: 'suggestions' })` hook
- ✅ Use `<GenerateButton />` component
- ✅ Remove direct edge function call

**Lines to Modify:**
- Replace: 116-133 (fetchPostSuggestions function)
- Replace: 349-366 (button component)

---

#### 4. `src/pages/UploadVideo.tsx`
**Current Issues:**
- Calls edge function directly (line 74)
- No Brand DNA usage
- Inconsistent error handling

**Required Changes:**
- ✅ Use `useAIGeneration({ type: 'enhancement' })` hook
- ✅ Pass Brand DNA from context to generation
- ✅ Use consistent error handling

**Lines to Modify:**
- Replace: 74-81 (edge function call)
- Replace: 87-89 (error handling)

---

#### 5. `src/components/VisualTemplateEditor.tsx`
**Current Issues:**
- No Brand DNA usage
- Calls parent's onRender with useAI flag
- Basic prompt validation only

**Required Changes:**
- ✅ Use `useAIGeneration({ type: 'template' })` hook
- ✅ Use `<GenerateButton />` component
- ✅ Pass Brand DNA to generation

**Lines to Modify:**
- Replace: 195-209 (handleGenerate function)
- Replace: 393-401 (button component)

---

#### 6. `src/components/WorkspaceDrawer.tsx`
**Current Issues:**
- Fetches Brand DNA independently (lines 49-84)
- Duplicate fetching logic

**Required Changes:**
- ❌ Remove duplicate Brand DNA fetching
- ✅ Use `useBrandDNA()` hook

**Lines to Modify:**
- Remove: 49-84 (fetchWorkspaceData function - Brand DNA part)
- Replace: 36-37 (brandAssets, brandVoice state)

---

#### 7. `src/pages/NewBrand.tsx`
**Current Issues:**
- Calls edge function with old structure (line 128)
- Doesn't update Brand DNA context after creation

**Required Changes:**
- ✅ Update to use Brand DNA context after brand creation
- ✅ Ensure new Brand DNA is loaded into context

**Lines to Modify:**
- Update: 128-138 (edge function call - ensure it creates Brand DNA)
- Add: Context refresh after brand creation

---

#### 8. `src/App.tsx`
**Current Issues:**
- No Brand DNA provider

**Required Changes:**
- ✅ Add `BrandDNAProvider` wrapper
- ✅ Wrap after `WorkspaceProvider`

**Lines to Modify:**
- Add: Import BrandDNAProvider
- Add: Wrap routes with BrandDNAProvider (after line 40)

---

### 🟡 HIGH PRIORITY: Refactor All Backend Edge Functions

All edge functions need to:
1. Accept unified Brand DNA structure (not fetch separately)
2. Accept unified request format
3. Return standardized response format
4. Use consistent error handling

#### 1. `supabase/functions/generate-brand-post/index.ts`
**Current Issues:**
- Fetches Brand DNA separately (lines 43-61)
- Different parameter structure
- Inconsistent error handling

**Required Changes:**
- ❌ Remove Brand DNA fetching (lines 43-61)
- ✅ Accept Brand DNA in request body
- ✅ Standardize request format: `{ brandDNA, prompt, type: 'content', templateId?, additionalContext? }`
- ✅ Standardize response format: `{ success: boolean, data?: any, contentId?: string, error?: string }`
- ✅ Consistent error handling

**Lines to Modify:**
- Remove: 43-61 (Brand DNA fetching)
- Replace: 25-37 (request parsing - accept brandDNA)
- Replace: 73-76 (API key check - move to unified handler)
- Replace: 84-333 (AI generation logic - use brandDNA from request)
- Replace: 311-321 (response format)

---

#### 2. `supabase/functions/generate-content/index.ts`
**Current Issues:**
- Fetches Brand DNA separately (lines 27-35)
- Different parameter structure
- Inconsistent error handling

**Required Changes:**
- ❌ Remove Brand DNA fetching
- ✅ Accept Brand DNA in request body
- ✅ Standardize request/response format
- ✅ Consistent error handling

**Lines to Modify:**
- Remove: 27-35 (Brand DNA fetching)
- Replace: 16-18 (request parsing)
- Replace: 43-46 (API key check)
- Replace: 65-261 (generation logic)

---

#### 3. `supabase/functions/generate-post-suggestions/index.ts`
**Current Issues:**
- Fetches Brand DNA separately (lines 39-49)
- Different parameter structure

**Required Changes:**
- ❌ Remove Brand DNA fetching
- ✅ Accept Brand DNA in request body
- ✅ Standardize request/response format

**Lines to Modify:**
- Remove: 39-49 (Brand DNA fetching)
- Replace: 30 (request parsing)
- Replace: 59-62 (API key check)
- Replace: 65-160 (generation logic)

---

#### 4. `supabase/functions/render-template/index.ts`
**Current Issues:**
- Fetches Brand DNA separately (lines 31-54)
- Complex parameter structure
- Inconsistent error handling

**Required Changes:**
- ❌ Remove Brand DNA fetching
- ✅ Accept Brand DNA in request body
- ✅ Standardize request/response format
- ✅ Consistent error handling

**Lines to Modify:**
- Remove: 31-54 (Brand DNA fetching)
- Replace: 26 (request parsing)
- Replace: 64-67 (API key check)
- Replace: 69-552 (generation logic)

---

#### 5. `supabase/functions/enhance-video/index.ts`
**Current Issues:**
- Fetches Brand DNA separately (lines 23-31)
- Different parameter structure

**Required Changes:**
- ❌ Remove Brand DNA fetching
- ✅ Accept Brand DNA in request body
- ✅ Standardize request/response format

**Lines to Modify:**
- Remove: 23-31 (Brand DNA fetching)
- Replace: 14 (request parsing)
- Replace: 44-47 (API key check)
- Replace: 65-213 (generation logic)

---

#### 6. `supabase/functions/generate-brand-dna/index.ts`
**Current Issues:**
- Doesn't save personality field
- Doesn't save copy_examples field
- Doesn't save style_preferences field

**Required Changes:**
- ✅ Save personality field (line 811)
- ✅ Save copy_examples field (line 811)
- ✅ Save style_preferences field (line 811)
- ✅ Update AI prompt to generate these fields

**Lines to Modify:**
- Update: 680-702 (AI prompt - include personality, copy examples, style preferences)
- Update: 809-824 (database update - include new fields)

---

### 🟢 MEDIUM PRIORITY: Create Type Definitions

**File:** `src/types/brandDNA.ts` (NEW)

**Required:**
- Define `BrandDNA` interface
- Define `AIGenerationRequest` interface
- Define `AIGenerationResponse` interface
- Export for use across frontend and backend

**Why:** Ensure type safety and consistency.

---

## Summary: What Needs to Be Built/Rebuilt

### 🆕 NEW FILES TO CREATE (5 files)
1. ✅ `src/contexts/BrandDNAContext.tsx` - **MUST CREATE**
2. ✅ `src/services/aiGeneration.ts` - **MUST CREATE**
3. ✅ `src/hooks/useAIGeneration.ts` - **MUST CREATE**
4. ✅ `src/components/GenerateButton.tsx` - **MUST CREATE**
5. ✅ `src/types/brandDNA.ts` - **MUST CREATE**

### 🔄 FILES TO REFACTOR (14 files)

**Frontend (8 files):**
1. ✅ `src/App.tsx` - Add Brand DNA provider
2. ✅ `src/pages/Create.tsx` - **MAJOR REFACTOR** (remove local fetching, use hooks)
3. ✅ `src/pages/BrandDNA.tsx` - **MAJOR REFACTOR** (remove local state, add new fields, fix validation)
4. ✅ `src/pages/Dashboard.tsx` - Use unified hooks
5. ✅ `src/pages/UploadVideo.tsx` - Use unified hooks
6. ✅ `src/components/VisualTemplateEditor.tsx` - Use unified hooks
7. ✅ `src/components/WorkspaceDrawer.tsx` - Remove duplicate fetching
8. ✅ `src/pages/NewBrand.tsx` - Update context after creation

**Backend (6 files):**
1. ✅ `supabase/functions/generate-brand-post/index.ts` - **MAJOR REFACTOR** (accept Brand DNA, standardize)
2. ✅ `supabase/functions/generate-content/index.ts` - **MAJOR REFACTOR** (accept Brand DNA, standardize)
3. ✅ `supabase/functions/generate-post-suggestions/index.ts` - **MAJOR REFACTOR** (accept Brand DNA, standardize)
4. ✅ `supabase/functions/render-template/index.ts` - **MAJOR REFACTOR** (accept Brand DNA, standardize)
5. ✅ `supabase/functions/enhance-video/index.ts` - **MAJOR REFACTOR** (accept Brand DNA, standardize)
6. ✅ `supabase/functions/generate-brand-dna/index.ts` - Add new fields

### 🗄️ DATABASE CHANGES (1 migration)
1. ✅ Add `personality`, `copy_examples`, `style_preferences` to `brand_voice` table

---

## Implementation Priority

### Phase 1: Foundation (CRITICAL)
1. Create database migration for new fields
2. Create `BrandDNAContext.tsx`
3. Create `types/brandDNA.ts`
4. Update `App.tsx` to include provider

### Phase 2: Unified Services (CRITICAL)
1. Create `services/aiGeneration.ts`
2. Create `hooks/useAIGeneration.ts`
3. Create `components/GenerateButton.tsx`

### Phase 3: Frontend Refactoring (HIGH)
1. Refactor `BrandDNA.tsx` (add new fields, use context)
2. Refactor `Create.tsx` (use hooks, remove local fetching)
3. Refactor other components one by one

### Phase 4: Backend Refactoring (HIGH)
1. Update all edge functions to accept unified Brand DNA
2. Standardize request/response formats
3. Implement consistent error handling

### Phase 5: Testing & Cleanup (MEDIUM)
1. Test all generation flows
2. Remove duplicate code
3. Update documentation

---

## Key Gaps Identified

1. ❌ **No centralized Brand DNA storage** - Each component fetches independently
2. ❌ **Missing database fields** - personality, copy_examples, style_preferences
3. ❌ **No unified AI generation service** - Each component calls edge functions directly
4. ❌ **No reusable button component** - Inconsistent validation and loading states
5. ❌ **Inconsistent request formats** - Each edge function has different parameters
6. ❌ **Inconsistent error handling** - Different patterns across components
7. ❌ **Inconsistent state management** - Different loading/error state patterns
8. ❌ **No unified workflow** - Each generation route works differently

---

## Estimated Refactoring Scope

- **New Code:** ~1,500 lines (5 new files)
- **Modified Code:** ~2,000 lines (14 files)
- **Removed Code:** ~500 lines (duplicate fetching logic)
- **Database Changes:** 1 migration (3 new columns)

**Total Impact:** Significant refactoring affecting core AI generation functionality across entire application.

