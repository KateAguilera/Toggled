# AI Generation Workflow Refactoring Plan

## Current State Analysis

### Brand DNA Storage (Current)
- **Location**: Supabase tables (`brand_assets`, `brand_voice`)
- **Access Pattern**: Each component fetches independently
- **Problems**:
  - Duplicate fetching logic across components
  - No centralized state management
  - Inconsistent data structure
  - No real-time updates when Brand DNA changes

### AI Generation Functions (Current)
**Frontend Calls:**
1. `Create.tsx` → `generate-brand-post` (manual & AI modes)
2. `BrandDNA.tsx` → `generate-brand-dna` (AI extraction)
3. `Dashboard.tsx` → `generate-post-suggestions`
4. `UploadVideo.tsx` → `enhance-video`
5. `VisualTemplateEditor.tsx` → `render-template` (via parent)
6. `NewBrand.tsx` → `generate-brand-dna`

**Backend Edge Functions:**
1. `supabase/functions/generate-brand-post/index.ts`
2. `supabase/functions/generate-brand-dna/index.ts`
3. `supabase/functions/generate-post-suggestions/index.ts`
4. `supabase/functions/generate-content/index.ts`
5. `supabase/functions/render-template/index.ts`
6. `supabase/functions/enhance-video/index.ts`

**Problems:**
- Each function has different parameter structure
- Inconsistent error handling
- Different ways of fetching Brand DNA
- No unified request format
- Inconsistent response format

### Button Logic (Current)
- `Create.tsx`: Complex validation with mode checks
- `BrandDNA.tsx`: Broken validation (only checks websiteUrl)
- `VisualTemplateEditor.tsx`: Basic prompt check
- `Dashboard.tsx`: Simple loading state

**Problems:**
- Inconsistent validation patterns
- No reusable button component
- Different loading state management

---

## New Architecture

### 1. Brand DNA Context (`src/contexts/BrandDNAContext.tsx`)
**Purpose**: Centralized Brand DNA storage and management

**Structure:**
```typescript
interface BrandDNA {
  // Brand Identity
  brandName: string;
  
  // Brand Voice & Tone
  tone: string;
  bio: string;
  keywords: string[];
  audience: string;
  personality: string; // NEW
  
  // Visual Identity
  colours: string[];
  fonts: string[];
  logoUrl: string | null;
  images: string[];
  
  // Content Examples (NEW)
  copyExamples?: string[];
  stylePreferences?: string[];
}

interface BrandDNAContextType {
  brandDNA: BrandDNA | null;
  loading: boolean;
  error: string | null;
  loadBrandDNA: (workspaceId: string) => Promise<void>;
  updateBrandDNA: (updates: Partial<BrandDNA>) => Promise<void>;
  refreshBrandDNA: () => Promise<void>;
}
```

**Responsibilities:**
- Fetch Brand DNA from Supabase on workspace change
- Cache Brand DNA in memory
- Provide Brand DNA to all components
- Auto-refresh when Brand DNA is updated

---

### 2. Unified AI Generation Service (`src/services/aiGeneration.ts`)
**Purpose**: Single entry point for all AI generation requests

**Structure:**
```typescript
interface AIGenerationRequest {
  // Brand DNA (from context)
  brandDNA: BrandDNA;
  
  // User Input
  prompt: string;
  
  // Generation Type
  type: 'content' | 'image' | 'suggestions' | 'enhancement' | 'template';
  
  // Optional Parameters
  templateId?: string;
  contentType?: string;
  additionalContext?: Record<string, any>;
}

interface AIGenerationResponse {
  success: boolean;
  data?: any;
  error?: string;
  contentId?: string;
}

async function generateWithAI(
  request: AIGenerationRequest
): Promise<AIGenerationResponse>
```

**Responsibilities:**
- Format unified request with Brand DNA + user input
- Route to appropriate edge function
- Handle errors consistently
- Return standardized response
- Retry logic
- Timeout handling

---

### 3. Unified AI Generation Hook (`src/hooks/useAIGeneration.ts`)
**Purpose**: React hook for AI generation with consistent state management

**Structure:**
```typescript
interface UseAIGenerationOptions {
  type: 'content' | 'image' | 'suggestions' | 'enhancement' | 'template';
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

function useAIGeneration(options: UseAIGenerationOptions) {
  return {
    generate: (prompt: string, additionalContext?: any) => Promise<void>;
    loading: boolean;
    error: string | null;
    reset: () => void;
  };
}
```

**Responsibilities:**
- Manage loading state
- Handle errors consistently
- Call unified AI service
- Trigger callbacks
- Auto-load Brand DNA from context

---

### 4. Unified Generate Button Component (`src/components/GenerateButton.tsx`)
**Purpose**: Reusable button with consistent validation and loading states

**Structure:**
```typescript
interface GenerateButtonProps {
  prompt: string;
  type: 'content' | 'image' | 'suggestions' | 'enhancement' | 'template';
  onGenerate: (prompt: string) => Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  children?: ReactNode;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}
```

**Validation Logic:**
- Check if Brand DNA exists
- Check if prompt is not empty
- Check if prompt meets length requirements
- Check if API key is configured (optional)

---

## Files to Create

1. **`src/contexts/BrandDNAContext.tsx`** - NEW
   - Brand DNA context provider
   - Auto-loads from Supabase
   - Provides Brand DNA to all components

2. **`src/services/aiGeneration.ts`** - NEW
   - Unified AI generation service
   - Routes to appropriate edge functions
   - Standardized error handling

3. **`src/hooks/useAIGeneration.ts`** - NEW
   - React hook for AI generation
   - Consistent state management
   - Auto-integrates with Brand DNA context

4. **`src/components/GenerateButton.tsx`** - NEW
   - Reusable generate button
   - Consistent validation
   - Consistent loading states

5. **`src/types/brandDNA.ts`** - NEW
   - TypeScript types for Brand DNA
   - Shared across frontend and backend

---

## Files to Modify

### Frontend Components

1. **`src/App.tsx`**
   - Add `BrandDNAProvider` wrapper
   - Wrap after `WorkspaceProvider`

2. **`src/pages/Create.tsx`**
   - Remove local Brand DNA fetching
   - Use `useBrandDNA()` hook
   - Use `useAIGeneration()` hook
   - Use `<GenerateButton />` component
   - Simplify validation logic

3. **`src/pages/BrandDNA.tsx`**
   - Remove local state management
   - Use `useBrandDNA()` hook
   - Update context when saving
   - Fix button validation

4. **`src/pages/Dashboard.tsx`**
   - Use `useAIGeneration()` for suggestions
   - Use `<GenerateButton />` component

5. **`src/pages/UploadVideo.tsx`**
   - Use `useAIGeneration()` for enhancement
   - Use Brand DNA from context

6. **`src/components/VisualTemplateEditor.tsx`**
   - Use `useAIGeneration()` hook
   - Use `<GenerateButton />` component

7. **`src/pages/NewBrand.tsx`**
   - Update to use Brand DNA context after creation

8. **`src/components/WorkspaceDrawer.tsx`**
   - Remove duplicate Brand DNA fetching
   - Use `useBrandDNA()` hook

### Backend Edge Functions

1. **`supabase/functions/generate-brand-post/index.ts`**
   - Accept unified Brand DNA structure
   - Standardize request/response format
   - Consistent error handling

2. **`supabase/functions/generate-content/index.ts`**
   - Accept unified Brand DNA structure
   - Standardize request/response format

3. **`supabase/functions/generate-post-suggestions/index.ts`**
   - Accept unified Brand DNA structure
   - Standardize request/response format

4. **`supabase/functions/render-template/index.ts`**
   - Accept unified Brand DNA structure
   - Standardize request/response format

5. **`supabase/functions/enhance-video/index.ts`**
   - Accept unified Brand DNA structure
   - Standardize request/response format

6. **`supabase/functions/generate-brand-dna/index.ts`**
   - Update to save in unified format
   - Include new fields (personality, copyExamples, stylePreferences)

---

## Database Schema Updates

### New Fields Needed

**`brand_voice` table:**
- Add `personality` TEXT column
- Add `copy_examples` JSONB column (array of strings)
- Add `style_preferences` JSONB column (array of strings)

**Migration needed:**
```sql
ALTER TABLE brand_voice 
ADD COLUMN personality TEXT,
ADD COLUMN copy_examples JSONB DEFAULT '[]'::jsonb,
ADD COLUMN style_preferences JSONB DEFAULT '[]'::jsonb;
```

---

## Implementation Steps

### Phase 1: Create Foundation
1. Create `BrandDNAContext.tsx`
2. Create `types/brandDNA.ts`
3. Create database migration for new fields
4. Update `App.tsx` to include Brand DNA provider

### Phase 2: Create Unified Services
1. Create `services/aiGeneration.ts`
2. Create `hooks/useAIGeneration.ts`
3. Create `components/GenerateButton.tsx`

### Phase 3: Refactor Frontend Components
1. Refactor `Create.tsx`
2. Refactor `BrandDNA.tsx`
3. Refactor `Dashboard.tsx`
4. Refactor `UploadVideo.tsx`
5. Refactor `VisualTemplateEditor.tsx`
6. Refactor `WorkspaceDrawer.tsx`
7. Refactor `NewBrand.tsx`

### Phase 4: Refactor Backend Functions
1. Update all edge functions to accept unified Brand DNA
2. Standardize request/response formats
3. Implement consistent error handling

### Phase 5: Testing & Cleanup
1. Test all generation flows
2. Remove duplicate code
3. Update documentation

---

## Key Changes Summary

### Before (Current)
```
Component → Fetch Brand DNA → Call Edge Function → Handle Response
(Each component does this differently)
```

### After (New)
```
Component → useBrandDNA() → useAIGeneration() → Unified Service → Edge Function
(All components follow same pattern)
```

### Benefits
1. ✅ Single source of truth for Brand DNA
2. ✅ Consistent validation logic
3. ✅ Consistent error handling
4. ✅ Reusable components
5. ✅ Easier to maintain
6. ✅ Easier to test
7. ✅ Better user experience

---

## Breaking Changes

1. **Edge Function Parameters**: All edge functions will need to accept unified Brand DNA structure
2. **Component Props**: Some components may need prop updates
3. **Database Schema**: New fields added to `brand_voice` table

---

## Migration Strategy

1. **Backward Compatible**: Keep old edge function signatures working during transition
2. **Gradual Migration**: Migrate one component at a time
3. **Feature Flag**: Option to use old or new system during transition
4. **Testing**: Test each component after migration

---

## Files Summary

**New Files (5):**
- `src/contexts/BrandDNAContext.tsx`
- `src/services/aiGeneration.ts`
- `src/hooks/useAIGeneration.ts`
- `src/components/GenerateButton.tsx`
- `src/types/brandDNA.ts`

**Modified Files (14):**
- `src/App.tsx`
- `src/pages/Create.tsx`
- `src/pages/BrandDNA.tsx`
- `src/pages/Dashboard.tsx`
- `src/pages/UploadVideo.tsx`
- `src/components/VisualTemplateEditor.tsx`
- `src/components/WorkspaceDrawer.tsx`
- `src/pages/NewBrand.tsx`
- `supabase/functions/generate-brand-post/index.ts`
- `supabase/functions/generate-content/index.ts`
- `supabase/functions/generate-post-suggestions/index.ts`
- `supabase/functions/render-template/index.ts`
- `supabase/functions/enhance-video/index.ts`
- `supabase/functions/generate-brand-dna/index.ts`

**Database Migration (1):**
- New migration file for `brand_voice` table updates

---

## Next Steps

1. Review this plan
2. Approve implementation
3. Implement Phase 1 (Foundation)
4. Test Phase 1
5. Continue with remaining phases

