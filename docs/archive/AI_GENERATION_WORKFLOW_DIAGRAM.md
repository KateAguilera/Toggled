# AI Generation Workflow Diagram

## Overview
This document maps the complete AI generation workflow from user input to UI response, identifying missing steps and broken flows.

---

## 1. CREATE CONTENT (AI Mode) - Primary Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER INPUT (Create.tsx)                                          │
├─────────────────────────────────────────────────────────────────┤
│ 1. User selects brand from dropdown                              │
│ 2. User toggles mode to "AI"                                     │
│ 3. User enters contentPrompt in textarea                         │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ BUTTON STATE VALIDATION (Create.tsx:567-571)                      │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Checks:                                                        │
│    - !loading                                                    │
│    - selectedBrandId exists                                     │
│    - mode === 'ai' && contentPrompt.trim()                      │
│    - mode === 'manual' && manualImage && headline.trim()        │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No prompt length validation (max 500 chars)                │
│    - No prompt quality check                                     │
│    - No API key availability check                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ FORM SUBMIT (Create.tsx:248-256)                                 │
├─────────────────────────────────────────────────────────────────┤
│ handleSubmit() → handleAISubmit()                                │
│                                                                  │
│ ✅ Validation:                                                   │
│    - selectedBrandId check (line 212)                           │
│    - contentPrompt.trim() check (line 217)                      │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No workspace validation                                     │
│    - No user authentication double-check                        │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ LOADING STATE (Create.tsx:222)                                   │
├─────────────────────────────────────────────────────────────────┤
│ setLoading(true)                                                 │
│                                                                  │
│ ✅ Shows overlay with spinner                                    │
│ ✅ Displays "Generating your branded content..."                 │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No progress indicator                                       │
│    - No estimated time                                           │
│    - No cancel option                                            │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ SUPABASE EDGE FUNCTION CALL (Create.tsx:226-234)                 │
├─────────────────────────────────────────────────────────────────┤
│ supabase.functions.invoke("generate-brand-post", {               │
│   body: {                                                        │
│     mode: 'ai',                                                  │
│     brandId, userId, workspaceId,                               │
│     contentPrompt                                                │
│   }                                                              │
│ })                                                               │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No timeout handling                                         │
│    - No retry logic                                              │
│    - No request cancellation                                     │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION: generate-brand-post (index.ts)                    │
├─────────────────────────────────────────────────────────────────┤
│ STEP 1: Parse Request (line 25-37)                               │
│   ✅ Extracts: mode, brandId, userId, workspaceId, contentPrompt │
│                                                                  │
│ STEP 2: Fetch Brand Data (line 43-61)                           │
│   ✅ Loads: brand, brandAssets, brandVoice                       │
│   ❌ MISSING: Error handling if brand not found                  │
│                                                                  │
│ STEP 3: Check API Key (line 73-76)                              │
│   ✅ Validates OPENAI_API_KEY exists                            │
│   ❌ BROKEN: Throws error but no graceful degradation           │
│                                                                  │
│ STEP 4: AI Text Generation (line 84-144)                        │
│   ├─ Build prompt with brand context                            │
│   ├─ Call OpenAI API (line 103-131)                             │
│   │  ✅ Uses gpt-4o model                                       │
│   │  ✅ Uses function calling for structured output             │
│   │  ❌ MISSING:                                                │
│   │     - No retry on failure                                   │
│   │     - No rate limit handling                                 │
│   │     - No token usage tracking                               │
│   ├─ Parse response (line 137-143)                              │
│   │  ❌ BROKEN: No validation of response structure            │
│   │  ❌ MISSING: Fallback if parsing fails                      │
│   └─ Set finalHeadline, finalBody, finalCta                     │
│                                                                  │
│ STEP 5: AI Image Generation (line 147-203)                       │
│   ├─ Build image prompt (line 148-155)                          │
│   ├─ Call DALL-E API (line 159-174)                             │
│   │  ✅ Uses dall-e-3 model                                     │
│   │  ✅ Size: 1024x1024                                         │
│   │  ❌ MISSING:                                                │
│   │     - No retry logic                                         │
│   │     - No content policy check                               │
│   │     - Hardcoded size (should be configurable)               │
│   ├─ Download generated image (line 183)                        │
│   │  ❌ MISSING: Error handling if download fails               │
│   └─ Upload to Supabase Storage (line 186-202)                  │
│      ❌ MISSING: Retry on upload failure                        │
│                                                                  │
│ STEP 6: Final Branded Image (line 206-277)                      │
│   ├─ Generate final composite image                             │
│   └─ Upload to storage                                          │
│                                                                  │
│ STEP 7: Save to Database (line 279-303)                         │
│   ✅ Inserts into generated_content table                        │
│   ❌ MISSING: Transaction rollback on failure                   │
│                                                                  │
│ STEP 8: Return Response (line 311-321)                          │
│   ✅ Returns: { success, contentId, finalImageUrl }             │
│   ❌ MISSING: Partial success handling                           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ ERROR HANDLING (Create.tsx:240-243)                              │
├─────────────────────────────────────────────────────────────────┤
│ catch (error) {                                                  │
│   console.error("Error generating content:", error);             │
│   toast.error(error.message || "Failed to generate content");    │
│ }                                                                │
│                                                                  │
│ ❌ BROKEN:                                                       │
│    - Generic error message doesn't help user                     │
│    - No distinction between API errors vs network errors        │
│    - No suggestion for user action                              │
│    - Error not logged to monitoring service                     │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ SUCCESS RESPONSE (Create.tsx:238-239)                            │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Shows success toast                                           │
│ ✅ Navigates to /content/${data.contentId}                      │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No loading state cleanup verification                      │
│    - No error if navigation fails                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. BRAND DNA GENERATION - Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER INPUT (BrandDNA.tsx)                                       │
├─────────────────────────────────────────────────────────────────┤
│ 1. User toggles to "AI Mode"                                    │
│ 2. User enters websiteUrl OR brandDescription                  │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ BUTTON STATE VALIDATION (BrandDNA.tsx:370)                       │
├─────────────────────────────────────────────────────────────────┤
│ disabled={aiLoading || !websiteUrl}                             │
│                                                                  │
│ ❌ BROKEN:                                                       │
│    - Only checks websiteUrl, ignores brandDescription            │
│    - Should be: !websiteUrl && !brandDescription                │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ PRE-GENERATION CLEAR (BrandDNA.tsx:244-252)                      │
├─────────────────────────────────────────────────────────────────┤
│ ❌ BROKEN:                                                       │
│    - Clears ALL existing data without user confirmation          │
│    - User loses manually entered data                            │
│    - No undo capability                                         │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION CALL (BrandDNA.tsx:257-263)                        │
├─────────────────────────────────────────────────────────────────┤
│ supabase.functions.invoke('generate-brand-dna', {               │
│   body: { workspace_id, website_url, brand_description }         │
│ })                                                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION: generate-brand-dna (index.ts)                     │
├─────────────────────────────────────────────────────────────────┤
│ STEP 1: Data Reset (line 485-498)                               │
│   ✅ Deletes existing brand_assets                               │
│   ❌ MISSING: Backup before deletion                              │
│                                                                  │
│ STEP 2: Website Scraping (if website_url provided)              │
│   ❌ MISSING: Not implemented in current code                    │
│                                                                  │
│ STEP 3: OpenAI API Call (line 710-726)                           │
│   ✅ Calls gpt-4o with brand description                         │
│   ❌ MISSING:                                                    │
│      - No retry logic                                            │
│      - No validation of JSON response                           │
│                                                                  │
│ STEP 4: Parse & Save Data (line 748-862)                         │
│   ✅ Parses JSON response                                        │
│   ✅ Saves to brand_assets and brand_voice                       │
│   ❌ MISSING:                                                    │
│      - No validation of parsed data                              │
│      - No rollback on partial failure                           │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ POST-GENERATION (BrandDNA.tsx:278-285)                           │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Waits 500ms for DB update                                     │
│ ✅ Reloads data from database                                    │
│ ✅ Refreshes workspaces                                          │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No verification that data was actually saved                │
│    - Fixed delay instead of polling                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. POST SUGGESTIONS - Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER ACTION (Dashboard.tsx)                                      │
├─────────────────────────────────────────────────────────────────┤
│ User clicks "Refresh Ideas" button                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ BUTTON STATE (Dashboard.tsx:349-366)                             │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Disabled during loadingSuggestions                            │
│ ✅ Shows spinner when loading                                   │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION CALL (Dashboard.tsx:121-123)                        │
├─────────────────────────────────────────────────────────────────┤
│ supabase.functions.invoke('generate-post-suggestions', {        │
│   body: { workspace_id }                                         │
│ })                                                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION: generate-post-suggestions (index.ts)               │
├─────────────────────────────────────────────────────────────────┤
│ STEP 1: Fetch Brand Voice (line 39-43)                           │
│   ✅ Loads brand_voice data                                      │
│                                                                  │
│ STEP 2: Fetch Recent Posts (line 52-57)                          │
│   ✅ Gets last 5 posts for context                               │
│                                                                  │
│ STEP 3: Build Prompt (line 65-96)                               │
│   ✅ Creates context-aware prompt                                │
│                                                                  │
│ STEP 4: Call OpenAI (line 100-113)                              │
│   ✅ Uses gpt-4o                                                 │
│   ❌ MISSING: Retry logic                                        │
│                                                                  │
│ STEP 5: Parse JSON (line 131-139)                                 │
│   ✅ Cleans markdown code blocks                                 │
│   ❌ BROKEN: No validation of JSON structure                     │
│   ❌ MISSING: Fallback if parsing fails                          │
│                                                                  │
│ STEP 6: Return Suggestions (line 143-146)                        │
│   ✅ Returns array of suggestions                                │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ UI UPDATE (Dashboard.tsx:126-132)                                 │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Sets suggestions state                                        │
│ ✅ Updates loading state                                         │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No error state handling                                     │
│    - No empty state message                                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. TEMPLATE RENDERING (AI Mode) - Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER INPUT (VisualTemplateEditor.tsx)                           │
├─────────────────────────────────────────────────────────────────┤
│ 1. User selects "AI Generation" tab                              │
│ 2. User enters contentPrompt                                    │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ BUTTON VALIDATION (VisualTemplateEditor.tsx:397)                 │
├─────────────────────────────────────────────────────────────────┤
│ disabled={mode === "ai" && !contentPrompt.trim()}                │
│                                                                  │
│ ✅ Validates prompt exists                                       │
│ ❌ MISSING:                                                      │
│    - No prompt length validation                                 │
│    - No validation for manual mode                              │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ GENERATE CLICK (VisualTemplateEditor.tsx:195-209)                │
├─────────────────────────────────────────────────────────────────┤
│ handleGenerate() → onRender(data)                               │
│                                                                  │
│ ✅ Passes: useAI, contentPrompt to parent                        │
│ ❌ MISSING:                                                      │
│    - No loading state in component                               │
│    - No error handling                                          │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ PARENT COMPONENT CALLS (TemplateDetail.tsx)                     │
├─────────────────────────────────────────────────────────────────┤
│ Calls render-template edge function                              │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - Flow not fully traceable in codebase                        │
│    - No clear error propagation                                  │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION: render-template (index.ts)                        │
├─────────────────────────────────────────────────────────────────┤
│ STEP 1: Check useAI flag (line 70)                               │
│   ✅ Only generates if useAI && contentPrompt                    │
│                                                                  │
│ STEP 2: Generate Text (line 74-140)                              │
│   ✅ Uses OpenAI function calling                                │
│   ❌ MISSING: Error recovery                                     │
│                                                                  │
│ STEP 3: Generate Images (line 189-308)                           │
│   ✅ Generates main, secondary, tertiary images                   │
│   ❌ MISSING:                                                    │
│      - No batch optimization                                     │
│      - Sequential generation (slow)                              │
│      - No partial failure handling                               │
│                                                                  │
│ STEP 4: Composite Final Image (line 331-499)                    │
│   ✅ Renders all elements on canvas                              │
│   ✅ Uploads to storage                                          │
│                                                                  │
│ STEP 5: Save Content (line 501-524)                              │
│   ✅ Saves to generated_content table                            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 5. VIDEO ENHANCEMENT - Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER ACTION (UploadVideo.tsx)                                    │
├─────────────────────────────────────────────────────────────────┤
│ 1. User uploads video file                                      │
│ 2. User enters requestText                                      │
│ 3. User clicks "Upload & Enhance"                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ VIDEO UPLOAD (UploadVideo.tsx:42-70)                             │
├─────────────────────────────────────────────────────────────────┤
│ ✅ Uploads to Supabase storage                                   │
│ ✅ Creates video_content record                                  │
│                                                                  │
│ ❌ MISSING:                                                      │
│    - No upload progress indicator                                │
│    - No file size validation                                    │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ AI ENHANCEMENT CALL (UploadVideo.tsx:74-81)                      │
├─────────────────────────────────────────────────────────────────┤
│ supabase.functions.invoke("enhance-video", {                    │
│   body: { videoContentId, brandId, requestText, userId }         │
│ })                                                               │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ EDGE FUNCTION: enhance-video (index.ts)                          │
├─────────────────────────────────────────────────────────────────┤
│ STEP 1: Fetch Brand & Video (line 23-42)                         │
│   ✅ Loads brand and video data                                  │
│                                                                  │
│ STEP 2: Generate Text Content (line 89-124)                      │
│   ✅ Calls OpenAI for hook, caption, hashtags                     │
│   ✅ Parses JSON response                                        │
│   ❌ MISSING: Retry logic                                        │
│                                                                  │
│ STEP 3: Generate Cover Image (line 131-158)                      │
│   ✅ Calls DALL-E for cover image                                │
│   ❌ BROKEN:                                                     │
│      - If image generation fails, entire operation fails         │
│      - Should allow partial success (text only)                  │
│                                                                  │
│ STEP 4: Update Video Record (line 161-174)                       │
│   ✅ Saves AI enhancements to database                           │
│   ❌ MISSING: Transaction safety                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## CRITICAL ISSUES SUMMARY

### 🔴 BROKEN FLOWS

1. **Brand DNA Button Validation**
   - Location: `BrandDNA.tsx:370`
   - Issue: Only checks `websiteUrl`, ignores `brandDescription`
   - Impact: Users can't generate with description only

2. **Brand DNA Data Loss**
   - Location: `BrandDNA.tsx:244-252`
   - Issue: Clears all data without confirmation
   - Impact: Users lose manually entered data

3. **Video Enhancement All-or-Nothing**
   - Location: `enhance-video/index.ts:131-158`
   - Issue: Image failure causes complete operation failure
   - Impact: Users lose text enhancements if image fails

4. **Missing Response Validation**
   - Location: Multiple edge functions
   - Issue: No validation of OpenAI response structure
   - Impact: Runtime errors from malformed responses

### 🟡 MISSING STEPS

1. **API Key Validation on Frontend**
   - Missing: Check if API key exists before allowing AI operations
   - Impact: Users get confusing errors after submitting

2. **Retry Logic**
   - Missing: Retry failed API calls
   - Impact: Temporary failures cause permanent errors

3. **Progress Indicators**
   - Missing: Real-time progress for long operations
   - Impact: Users don't know if operation is stuck

4. **Error Recovery**
   - Missing: Partial success handling
   - Impact: One failure causes complete operation failure

5. **Request Cancellation**
   - Missing: Ability to cancel in-progress requests
   - Impact: Users can't stop expensive operations

6. **Cost Tracking**
   - Missing: Logging of API usage
   - Impact: Cannot monitor or optimize costs

7. **Timeout Handling**
   - Missing: Timeouts for long-running operations
   - Impact: Requests can hang indefinitely

8. **Data Validation**
   - Missing: Validation of AI-generated data before saving
   - Impact: Invalid data can be saved to database

### 🟢 WORKING CORRECTLY

1. ✅ Button disable states (mostly)
2. ✅ Loading state management
3. ✅ Basic error handling with toasts
4. ✅ Navigation after success
5. ✅ API key checking in edge functions
6. ✅ Database saving after generation

---

## RECOMMENDED FIXES (Priority Order)

### Priority 1 (Critical)
1. Fix Brand DNA button validation
2. Add confirmation dialog before clearing data
3. Add response structure validation
4. Implement partial success handling for video enhancement

### Priority 2 (High)
1. Add API key validation on frontend
2. Implement retry logic with exponential backoff
3. Add timeout handling
4. Add request cancellation

### Priority 3 (Medium)
1. Add progress indicators
2. Add cost tracking
3. Improve error messages
4. Add data validation before saving

### Priority 4 (Low)
1. Extract model names to config
2. Add batch optimization for image generation
3. Add monitoring/logging service integration
4. Add A/B testing capability

