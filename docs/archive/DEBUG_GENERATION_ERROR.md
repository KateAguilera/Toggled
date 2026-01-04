# Debug "Unexpected error" in Content Lab

## Quick Fix Steps

### Step 1: Check Browser Console Logs

1. Open your browser's Developer Tools (F12 or Cmd+Option+I on Mac)
2. Go to the **Console** tab
3. Clear the console (trash icon)
4. Try generating content again
5. Look for these log lines:

```
[ContentLab] Starting generation with: { workspaceId: "...", ... }
[callEdgeFunction] Calling generate-content-lab with body: { ... }
[callEdgeFunction] generate-content-lab response status: 400 (or 500)
[callEdgeFunction] generate-content-lab raw response: { "error": "..." }
```

### Step 2: Common Error Messages and Fixes

**Error: "workspaceId is required"**
- **Cause:** Workspace ID not being passed correctly
- **Fix:** Check console logs for `workspaceId` value
- **Status:** Should be fixed now

**Error: "Brand settings not found for workspace"**
- **Cause:** No Brand DNA created for this workspace
- **Fix:** Go to Brand DNA page and save at least the brand name
- **Action:** Add minimum brand info

**Error: "OPENAI_API_KEY is not configured"**
- **Cause:** OpenAI API key not set in Supabase secrets
- **Fix:** Run these commands:
  ```bash
  cd "/Users/kateaguilera/Toggled Cursor 1.0/brand-spark-ai-51"
  npx supabase secrets set OPENAI_API_KEY="your-key-here"
  ```

**Error: "Failed to fetch"**
- **Cause:** Edge function not deployed or network issue
- **Fix:** Redeploy the functions:
  ```bash
  npx supabase functions deploy generate-content-lab
  npx supabase functions deploy generate-image-lab
  ```

**Error: "Not authenticated"**
- **Cause:** Session expired
- **Fix:** Log out and log back in

### Step 3: Restart Dev Server (If needed)

If you made code changes and they're not showing up:

```bash
# Stop the current dev server (Ctrl+C)
# Then restart:
cd "/Users/kateaguilera/Toggled Cursor 1.0/brand-spark-ai-51"
npm run dev
```

### Step 4: Test with Minimal Prompt

Try this exact prompt to rule out prompt-related issues:

```
Test post for product launch
```

Toggle images **OFF** for first test.

## What I Just Fixed

✅ Added extensive console logging  
✅ Improved error message extraction  
✅ Added debug info before generation starts  
✅ Fixed TypeScript types for responses  

## How to Share Error Details

If you still see "Unexpected error", please share:

1. **Screenshot of Browser Console** showing:
   - `[ContentLab] Starting generation with:` log
   - `[callEdgeFunction]` logs
   - Any red error messages

2. **What you see:**
   - Workspace name
   - Does Brand DNA exist? (go to Brand DNA page)
   - Is the image toggle on or off?

## Manual Test Checklist

### Test 1: Verify Workspace Setup
- [ ] Go to Brand DNA page
- [ ] Confirm brand name is set
- [ ] Confirm at least one color is set
- [ ] Click "Save Brand DNA"
- [ ] See success toast

### Test 2: Verify Console Logs
- [ ] Open browser Console (F12)
- [ ] Go to Content Lab
- [ ] Enter prompt: "Test post"
- [ ] Click "Generate"
- [ ] See `[ContentLab] Starting generation with:` log
- [ ] Note the workspaceId value
- [ ] Note the response status code
- [ ] Note any error messages

### Test 3: Verify Edge Function Deployment
- [ ] Open https://supabase.com/dashboard
- [ ] Go to your project
- [ ] Click "Edge Functions" in sidebar
- [ ] Verify these functions are deployed:
  - `generate-content-lab`
  - `generate-image-lab`
  - `update-brand-settings`

## Likely Root Causes (In Order)

1. **Missing Brand DNA** (Most common)
   - Edge function returns: "Brand settings not found for workspace"
   - Solution: Create Brand DNA first

2. **Missing OpenAI API Key**
   - Edge function returns: "OPENAI_API_KEY is not configured"
   - Solution: Set secret in Supabase

3. **Edge Function Not Deployed**
   - Browser shows: "Failed to fetch"
   - Solution: Deploy functions

4. **Code Not Updated**
   - Dev server needs restart
   - Solution: Hard refresh (Cmd+Shift+R) or restart dev server

## Next Steps

1. Check browser console and share the error message
2. Verify Brand DNA exists
3. If still stuck, share screenshot of console logs

The improved error handling should now show the actual error instead of "Unexpected error"!

