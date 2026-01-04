# Edge Function Connection Fix

## Problem Identified

Your `VITE_SUPABASE_PUBLISHABLE_KEY` is not a valid Supabase anon key. 

**Current value:** `sb_publishable_hANszJ2u71vsJR5TfH7Zpg_H1D6q4st`
**Expected format:** A JWT token starting with `eyJ...` (much longer)

## Solution

### Get Your Correct Anon Key

1. **Go to Supabase Dashboard:**
   - Visit: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/settings/api

2. **Copy the Anon Key:**
   - Look for **"Project API keys"** section
   - Find the **"anon"** or **"public"** key
   - It should look like: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3Mi...` (very long)

3. **Update Your .env File:**
   ```bash
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_ACTUAL_ANON_KEY_HERE
   ```

4. **Restart Your Dev Server:**
   ```bash
   # Stop the server (Ctrl+C)
   npm run dev
   ```

## What I Already Fixed

✅ Modified `src/actions/edgeFunctions.ts` to:
   - Skip the invalid apikey header automatically
   - Only use apikey if it's a valid JWT format
   - Add detailed logging for debugging

✅ The Authorization header (Bearer token from user session) will still work

## Test After Fixing

1. Restart your dev server
2. Try creating a workspace with any URL (e.g., https://arrise.com)
3. Check browser console for detailed logs
4. If it still fails, share the console output

## Temporary Workaround

I've updated the code to work even with the invalid apikey. The Authorization Bearer token (from your login session) should be sufficient for authenticated requests. **Try creating a workspace now** - it might work without updating the .env!

## If It Still Doesn't Work

The issue might be:
- Edge function not deployed
- CORS configuration
- Authentication issues

Share the browser console logs (all messages starting with `[callEdgeFunction]`) and we'll debug further.

