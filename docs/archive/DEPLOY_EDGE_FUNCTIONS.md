# Deploy Edge Functions to Supabase

## Quick Fix: Deploy Your Edge Functions

Your edge functions exist locally but may not be deployed to your Supabase project yet.

### Step 1: Install Supabase CLI (if not installed)

```bash
npm install -g supabase
```

### Step 2: Login to Supabase

```bash
npx supabase login
```

### Step 3: Link Your Project

```bash
cd "/Users/kateaguilera/Toggled Cursor 1.0/brand-spark-ai-51"
npx supabase link --project-ref ohxzpsqckibbmajgpbkk
```

### Step 4: Set Edge Function Secrets

```bash
# Set OpenAI API Key (required for scraping/AI features)
npx supabase secrets set OPENAI_API_KEY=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

# Set LinkedIn secrets (if using LinkedIn integration)
npx supabase secrets set LINKEDIN_CLIENT_ID=78fh5zcxm5bwq5
npx supabase secrets set LINKEDIN_CLIENT_SECRET=WPL_AP1.DG04IuQbUuOChfOq.GWwtxg==
```

### Step 5: Deploy All Edge Functions

```bash
# Deploy the workspace creation function
npx supabase functions deploy create-workspace-with-scrape

# Deploy the brand settings update function
npx supabase functions deploy update-brand-settings

# Deploy other AI generation functions
npx supabase functions deploy generate-content
npx supabase functions deploy generate-brand-post
npx supabase functions deploy generate-post-suggestions
npx supabase functions deploy generate-content-lab
npx supabase functions deploy generate-image-lab
npx supabase functions deploy enhance-video
npx supabase functions deploy render-template
npx supabase functions deploy generate-brand-dna
npx supabase functions deploy linkedin-analytics
npx supabase functions deploy linkedin-oauth-callback
npx supabase functions deploy process-scheduled-posts
```

### Or Deploy All at Once:

```bash
npx supabase functions deploy
```

## Verify Deployment

After deploying, check if your functions are live:

1. Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/functions
2. You should see all your functions listed
3. Check the deployment status

## Test Your App

1. Restart your dev server: `npm run dev`
2. Try creating a workspace with https://arrise.com
3. Check browser console for logs

## Common Deployment Issues

### Issue: "Project not linked"
**Fix:** Run `npx supabase link --project-ref ohxzpsqckibbmajgpbkk`

### Issue: "No access token"
**Fix:** Run `npx supabase login` first

### Issue: "Secrets not set"
**Fix:** Edge functions need environment variables. Set them with:
```bash
npx supabase secrets set OPENAI_API_KEY=your_key_here
```

### Issue: "Function fails with 500 error"
**Fix:** Check function logs:
```bash
npx supabase functions logs create-workspace-with-scrape
```



