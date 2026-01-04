# Deploy Fix for "Generation failed / Load failed"

## Changes Made

### 1. Home.tsx - Better error handling
- Added detailed logging around fetch
- Better error message extraction
- Network error handling

### 2. CampaignDetail.tsx - Better logging
- Added logging for creatives loading
- Shows count and data in console

### 3. generate-campaign/index.ts - Fixed response and image generation
- Added `status: 200` to success response
- Added try/catch around image generation
- Falls back to placeholder image if Replicate fails
- Logs created creative IDs

## Deploy Command

Run this in your terminal:

```bash
npx supabase functions deploy generate-campaign
```

## After Deployment

1. Refresh your browser (Cmd+Shift+R)
2. Open browser console (F12)
3. Try generating a new campaign
4. Watch the console for `[handleGenerate]` and `[CampaignDetail]` logs
5. The error should be fixed or you'll see the actual error message

## Expected Behavior

- Campaign should be created
- Creatives should be created (with placeholder images if Replicate fails)
- You should see creatives in the campaign detail page
- No more "Load failed" error


