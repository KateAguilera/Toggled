# Check Supabase Logs for Image Generation Errors

## The Problem

Image generation is being called but returning `image_url: null`. The edge function logs will show us why.

## Quick Fix: Check Supabase Edge Function Logs

### Step 1: Go to Supabase Logs

Open: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/logs/edge-functions

### Step 2: Filter to generate-image-lab

1. Look for the function dropdown
2. Select: `generate-image-lab`
3. Look at the most recent logs (last few minutes)

### Step 3: Look for Error Messages

Search for these log lines:
- `[generate-image-lab] DALL-E 3 error`
- `[generate-image-lab] Upload error`
- `Failed to download image`
- `Failed to generate/upload image`

## Most Likely Issues

### Issue 1: Storage Bucket Doesn't Exist
**Error:** `Bucket not found` or `generated-content does not exist`

**Fix:** Create the storage bucket:
1. Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/storage/buckets
2. Click "New bucket"
3. Name: `generated-content`
4. Toggle "Public bucket" ON ✅
5. Click "Create bucket"

### Issue 2: DALL-E API Error
**Error:** `OpenAI error:` or `DALL-E 3 error:`

**Fix:** Check your OpenAI API key has DALL-E access and sufficient credits

### Issue 3: Storage Upload Permission Error
**Error:** `Permission denied` or `Access denied`

**Fix:** Make sure the bucket is public

## Quick Test After Checking Logs

Once you identify and fix the issue:
1. Try generating again
2. Check if image appears
3. If still fails, share the Supabase logs

---

**Check the Supabase logs now and let me know what error you see!**



