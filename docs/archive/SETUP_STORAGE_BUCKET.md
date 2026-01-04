# Setup Supabase Storage Bucket for Images

## Quick Setup Required

The images now need a storage bucket to save them permanently. Follow these steps:

### Step 1: Go to Supabase Storage

1. Open: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/storage/buckets
2. Click **"New bucket"** (or check if `generated-content` already exists)

### Step 2: Create Bucket (if it doesn't exist)

**If you see a bucket named `generated-content`:**
- ✅ You're all set! Skip to Step 3.

**If you DON'T see it:**
1. Click **"New bucket"**
2. Name: `generated-content`
3. Toggle **"Public bucket"** to **ON** ✅
4. Click **"Create bucket"**

### Step 3: Verify Bucket is Public

1. Click on the `generated-content` bucket
2. Click **"Policies"** tab (or Settings icon)
3. Make sure it says **"Public bucket"** or has a policy allowing public access
4. If not public, toggle it to public

### Step 4: Test Image Generation

1. Refresh your app
2. Go to Content Lab
3. Toggle images ON
4. Click "Generate"
5. Wait ~15 seconds
6. **Images should now be permanent!** 🎉

## What This Does

**Before (temporary):**
- DALL-E 3 generates image
- OpenAI hosts on their CDN
- URL expires after 1 hour
- ❌ Images disappear

**After (permanent):**
- DALL-E 3 generates image
- Edge function downloads from OpenAI
- Uploads to Supabase Storage
- Gets permanent public URL
- ✅ Images never expire!

## File Structure

Images are saved as:
```
generated-content/
  generated-images/
    {workspace_id}/
      {timestamp}-{random}.png
```

Example:
```
generated-content/generated-images/1445420c-23e3-4a0b-9685-954f4d6a9989/1732482156000-abc123.png
```

## Storage Costs

Supabase Storage pricing:
- **First 1 GB:** Free
- **After 1 GB:** $0.021 per GB/month

Image sizes:
- 1024x1024 PNG: ~1-2 MB each
- 500 images: ~500 MB - 1 GB (still free!)
- 1000 images: ~1-2 GB (~$0.02/month)

Very affordable! 💰

## Troubleshooting

### Error: "Bucket not found"
**Solution:** Create the `generated-content` bucket (see Step 2)

### Error: "Access denied" or "Permission denied"
**Solution:** Make sure bucket is set to **Public** (see Step 3)

### Error: "File already exists"
**Solution:** This shouldn't happen (we use unique filenames with timestamp + random string)

### Images still showing "Prompt saved"
**Solution:** 
1. Check browser console for errors
2. Verify bucket exists and is public
3. Try generating again

## Manual Check

To verify it's working, after generating an image:

1. Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/storage/buckets/generated-content
2. Navigate to: `generated-images/{your-workspace-id}/`
3. You should see PNG files with timestamps
4. Click one to preview it

## Next Steps

Once the bucket is set up:
- ✅ All new images will be permanent
- ✅ No more expiring URLs
- ✅ Images load instantly
- ✅ Can download anytime

**Set up the bucket now and test!** 🚀

