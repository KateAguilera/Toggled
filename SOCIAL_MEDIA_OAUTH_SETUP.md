# Social Media OAuth Setup Guide

## Current Status

### ⚠️ LinkedIn (Needs Redirect URI Setup)
- LinkedIn Client ID is configured: `78fh5zcxm5bwq5`
- **Issue**: The redirect URI needs to be added to LinkedIn's app settings
- **Error**: "The redirect_uri does not match the registered value"

### ❌ Instagram & Facebook (Need Setup)
- These need OAuth apps to be created on their developer platforms
- You'll see an error message when clicking these buttons until configured

---

## 🔧 FIX LINKEDIN NOW

### The Problem
You're seeing: **"The redirect_uri does not match the registered value"**

This means the redirect URL needs to be added to LinkedIn's app settings.

### The Solution (2 minutes)

1. **Get Your Redirect URI**
   - It's shown in the Settings page (refresh to see it)
   - Format: `https://YOUR-PROJECT.supabase.co/functions/v1/linkedin-oauth-callback`
   - Example: `https://ohxzpsqckibbmajgpbkk.supabase.co/functions/v1/linkedin-oauth-callback`

2. **Add to LinkedIn App**
   - Go to: https://www.linkedin.com/developers/apps
   - Click on your app (Client ID: `78fh5zcxm5bwq5`)
   - Navigate to: **Auth** tab
   - Under **Redirect URLs**, click **"Add redirect URL"**
   - Paste your Supabase URL: `https://YOUR-PROJECT.supabase.co/functions/v1/linkedin-oauth-callback`
   - Click **Update**

3. **Test Connection**
   - Go back to your app's Settings page
   - Click "Connect LinkedIn" again
   - Should now redirect to LinkedIn authorization
   - Approve and you'll be connected! ✅

### Don't Have Access to LinkedIn App?

If you don't own the LinkedIn app (Client ID: `78fh5zcxm5bwq5`), you have two options:

**Option A: Create Your Own LinkedIn App** (Recommended)
1. Go to: https://www.linkedin.com/developers/apps
2. Click **"Create app"**
3. Fill in:
   - App name: Your app name
   - LinkedIn Page: Your company page
   - Privacy policy URL: (required)
   - App logo: (optional)
4. Once created, go to **Products** tab
5. Request access to: **"Share on LinkedIn"** and **"Sign In with LinkedIn using OpenID Connect"**
6. Go to **Auth** tab
7. Copy your **Client ID** and **Client Secret**
8. Add your redirect URI: `https://YOUR-PROJECT.supabase.co/functions/v1/linkedin-oauth-callback`
9. Update the code with your new Client ID (see below)

**Option B: Skip LinkedIn for Now**
- Use Instagram/Facebook instead (once configured)
- Or test without social integrations for MVP

---

## Quick Setup Steps

### Option 1: For MVP Testing (Skip Instagram/Facebook for now)
Since this is an MVP, you can:
1. **Use LinkedIn only** for testing the scheduling feature
2. Set up Instagram/Facebook later when ready to launch

### Option 2: Full Setup (All Platforms)

#### Instagram Setup

1. **Create Instagram Basic Display App**
   - Go to: https://developers.facebook.com/apps
   - Create new app → "Business" type
   - Add "Instagram Basic Display" product
   - Configure OAuth Redirect URL:
     ```
     https://your-supabase-url.supabase.co/functions/v1/instagram-oauth-callback
     ```

2. **Get Your Credentials**
   - Copy your Instagram App ID
   - Add to `.env.local`:
     ```bash
     VITE_INSTAGRAM_CLIENT_ID=your-instagram-app-id-here
     ```

3. **Configure Edge Function**
   - Set Supabase secret:
     ```bash
     supabase secrets set INSTAGRAM_CLIENT_SECRET=your-instagram-secret
     ```

#### Facebook Setup

1. **Create Facebook App**
   - Go to: https://developers.facebook.com/apps
   - Create new app → "Business" type
   - Add "Facebook Login" product
   - Configure OAuth Redirect URL:
     ```
     https://your-supabase-url.supabase.co/functions/v1/facebook-oauth-callback
     ```

2. **Add Pages Permissions**
   - In App Review → Permissions and Features
   - Request: `pages_manage_posts`, `pages_read_engagement`

3. **Get Your Credentials**
   - Copy your Facebook App ID
   - Add to `.env.local`:
     ```bash
     VITE_FACEBOOK_APP_ID=your-facebook-app-id-here
     ```

4. **Configure Edge Function**
   - Set Supabase secret:
     ```bash
     supabase secrets set FACEBOOK_APP_SECRET=your-facebook-secret
     ```

---

## Environment Variables

Create a `.env.local` file in your project root:

```bash
# Supabase (already configured)
VITE_SUPABASE_URL=your-current-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-current-key

# Social Media OAuth (add these)
VITE_INSTAGRAM_CLIENT_ID=
VITE_FACEBOOK_APP_ID=
```

After adding credentials:
1. Restart your development server
2. Refresh the Settings page
3. Try connecting accounts

---

## Testing Right Now

**LinkedIn should work immediately!** Try this:

1. Refresh your browser
2. Go to Settings in the sidebar
3. Click "Connect LinkedIn"
4. You should be redirected to LinkedIn's authorization page
5. After approving, you'll be redirected back and see "Connected ✅"

If LinkedIn doesn't work, check the browser console for errors and let me know what you see.

---

## For Instagram & Facebook

Until you set up OAuth apps, clicking these buttons will show:
- ❌ "Instagram Not Configured" error message
- ❌ "Facebook Not Configured" error message

This is expected and normal for MVP testing!

