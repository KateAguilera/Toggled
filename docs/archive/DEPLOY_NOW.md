# Deploy Functions to Fix CORS Error

## The Problem

Your edge functions are returning **404 errors** and **CORS errors** because they're not deployed to Supabase yet.

## Quick Fix - Deploy the Functions

### Option 1: Run the deployment script

```bash
./deploy-functions.sh
```

### Option 2: Deploy manually

```bash
npx supabase functions deploy generate-campaign
npx supabase functions deploy suggest-campaigns
```

### Option 3: Use Supabase CLI directly (if installed)

```bash
supabase functions deploy generate-campaign
supabase functions deploy suggest-campaigns
```

## After Deployment

1. **Set your API keys** (if not already set):
   ```bash
   npx supabase secrets set OPENAI_API_KEY=sk-your-key-here
   npx supabase secrets set REPLICATE_API_KEY=r8-your-key-here
   ```

2. **Verify functions are deployed:**
   ```bash
   npx supabase functions list
   ```
   
   You should see:
   - generate-campaign
   - suggest-campaigns
   - (and others)

3. **Refresh your browser** (hard refresh: Cmd+Shift+R)

4. **Try generating a campaign again**

## Expected Result

After deployment:
- ❌ CORS errors → ✅ Gone
- ❌ 404 errors → ✅ Gone
- ✅ Either success or a different error (API key, etc.)

## If You Still See Errors

If you see a new error like:
- "OPENAI_API_KEY environment variable is not set" → Set the API key
- "Failed to fetch brand settings" → Go to Brand DNA page and save settings
- "OpenAI API error (401)" → Your API key is invalid

These are **progress** - it means the functions are deployed and running!

## Current Status

Based on your console errors:
- Functions exist in code ✅
- CORS headers updated ✅
- Functions NOT deployed ❌ ← **This is the issue**

**Action needed:** Deploy the functions using one of the options above.
