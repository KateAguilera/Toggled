# CORS Issue Fix

## Problem

The browser is blocking requests from `http://localhost:8083` to your Supabase edge functions due to CORS policy.

**Error:**
```
Access to fetch at 'https://ohxzpsqckibbmajgpbkk.supabase.co/functions/v1/generate-campaign' 
from origin 'http://localhost:8083' has been blocked by CORS policy
```

## Root Cause

The edge functions' CORS headers were incomplete. They had:
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
```

But were missing the `Access-Control-Allow-Methods` header.

## Fix Applied

Updated CORS headers in:
- `supabase/functions/generate-campaign/index.ts`
- `supabase/functions/suggest-campaigns/index.ts`

New headers:
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
```

## Deploy the Fix

Run these commands to deploy the updated functions:

```bash
cd supabase

# Deploy generate-campaign function
supabase functions deploy generate-campaign

# Deploy suggest-campaigns function
supabase functions deploy suggest-campaigns
```

## Verify the Fix

1. After deploying, refresh your browser
2. Try generating a campaign again
3. The CORS errors should be gone
4. You should see new errors (if any) related to the actual function logic, not CORS

## If CORS Errors Persist

If you still see CORS errors after deploying, check:

1. **Functions are deployed:**
   ```bash
   supabase functions list
   ```

2. **Clear browser cache:**
   - Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)
   - Or clear cache in DevTools

3. **Check Supabase project settings:**
   - Go to Supabase Dashboard → Settings → API
   - Verify your project URL matches what's in your `.env` file

## Other Edge Functions

If you encounter CORS errors with other functions, apply the same fix:

```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', // Add this line
};
```

Then redeploy that function.


