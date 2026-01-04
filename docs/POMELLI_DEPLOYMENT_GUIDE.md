# Pomelli-Style System Deployment Guide

## Overview

This guide covers the complete deployment process for the Pomelli-style campaign and creative management system.

---

## Prerequisites

### Required Accounts & Services
- ✅ Supabase project (already configured)
- ✅ OpenAI API key (for GPT-4o-mini)
- ✅ Replicate API key (for Flux.1 Pro image generation)
- ✅ Node.js 18+ installed
- ✅ Supabase CLI installed

### Environment Variables
Ensure these are set in your Supabase project:
```bash
OPENAI_API_KEY=sk-...
REPLICATE_API_KEY=r8_...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

---

## Step 1: Install Dependencies

### Frontend Dependencies
```bash
npm install
```

This will install the newly added dependencies:
- `html2canvas@^1.4.1` - For client-side creative rendering
- `@types/html2canvas@^1.0.0` - TypeScript types

### Verify Installation
```bash
npm list html2canvas
# Should show: html2canvas@1.4.1
```

---

## Step 2: Database Migrations

### Run All Migrations
```bash
# Navigate to project root
cd /Users/kateaguilera/Toggled\ Cursor\ 1.0/brand-spark-ai-51

# Apply migrations
supabase db push
```

### Migrations to Apply
The following migrations will be applied:

1. **`20251201000000_create_campaigns.sql`**
   - Creates `campaigns` table
   - Adds indexes and RLS policies

2. **`20251201000001_create_creatives.sql`**
   - Creates `creatives` table with visibility toggles
   - Adds indexes and RLS policies

3. **`20251201000002_enhance_brand_settings.sql`**
   - Adds `tagline`, `brand_values`, `brand_images`, `fonts`, `domain` to `brand_settings`

### Verify Migrations
```bash
# Check tables exist
supabase db diff

# Or connect to database
psql $DATABASE_URL
\dt public.campaigns
\dt public.creatives
\d public.brand_settings
```

---

## Step 3: Deploy Edge Functions

### Deploy All Pomelli Functions
```bash
# Deploy campaign generation
supabase functions deploy generate-campaign

# Deploy campaign suggestions
supabase functions deploy suggest-campaigns

# Deploy background regeneration
supabase functions deploy regenerate-creative-background

# Deploy text alternatives
supabase functions deploy generate-header-alternatives
supabase functions deploy generate-description-alternatives
supabase functions deploy generate-cta-options
```

### Set Environment Variables for Functions
```bash
# Set OpenAI API key
supabase secrets set OPENAI_API_KEY=sk-...

# Set Replicate API key
supabase secrets set REPLICATE_API_KEY=r8_...

# Verify secrets
supabase secrets list
```

### Test Edge Functions
```bash
# Test generate-campaign
curl -X POST \
  https://your-project.supabase.co/functions/v1/generate-campaign \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"workspaceId":"uuid-here","prompt":"Test campaign"}'

# Test suggest-campaigns
curl -X POST \
  https://your-project.supabase.co/functions/v1/suggest-campaigns \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"workspaceId":"uuid-here"}'
```

---

## Step 4: Update Supabase Types (Optional but Recommended)

### Generate TypeScript Types
```bash
# Generate types from database schema
supabase gen types typescript --local > src/integrations/supabase/types.ts
```

This will include the new `campaigns` and `creatives` tables in your TypeScript types.

---

## Step 5: Frontend Build & Deploy

### Development Mode
```bash
npm run dev
```

Navigate to:
- `http://localhost:5173/workspaces/{workspaceId}/home` - Pomelli home page
- `http://localhost:5173/workspaces/{workspaceId}/brand-dna` - Enhanced Brand DNA

### Production Build
```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

### Deploy Frontend
Depending on your hosting platform:

**Vercel:**
```bash
vercel deploy --prod
```

**Netlify:**
```bash
netlify deploy --prod
```

**Custom Server:**
```bash
# Build
npm run build

# Serve dist folder
npx serve -s dist
```

---

## Step 6: Post-Deployment Verification

### Checklist

#### Database
- [ ] `campaigns` table exists
- [ ] `creatives` table exists
- [ ] `brand_settings` has new columns (tagline, brand_images, etc.)
- [ ] RLS policies are active
- [ ] Indexes are created

#### Edge Functions
- [ ] All 6 functions deployed successfully
- [ ] Environment variables set (OPENAI_API_KEY, REPLICATE_API_KEY)
- [ ] Functions respond to test requests
- [ ] CORS headers working

#### Frontend
- [ ] html2canvas installed
- [ ] Navigation includes "Campaigns (Pomelli)"
- [ ] All routes accessible
- [ ] No console errors on page load

#### End-to-End Flow
- [ ] Can access Brand DNA page
- [ ] Can upload brand images
- [ ] Can navigate to Campaigns home
- [ ] Campaign suggestions load
- [ ] Can generate a campaign
- [ ] Campaign creates 4-6 creatives
- [ ] Can view campaign detail
- [ ] Can edit creative
- [ ] Can toggle visibility
- [ ] Can regenerate background
- [ ] Can generate text alternatives
- [ ] Can download creative

---

## Step 7: Initial Data Setup

### Create Test Workspace

1. **Sign in** to your application
2. **Create a workspace** (if not exists)
3. **Navigate to Brand DNA** (`/workspaces/{id}/brand-dna`)
4. **Fill in required fields:**
   - Brand Name
   - Domain
   - Tagline
   - Brand Values (e.g., "Innovation", "Quality", "Trust")
   - Upload 2-3 brand images
   - Add brand fonts (e.g., "Inter", "Roboto")
   - Set color palette (3-5 colors)
   - Set tone of voice
   - Set audience description
5. **Save changes**

### Generate First Campaign

1. **Navigate to Campaigns** (`/workspaces/{id}/home`)
2. **Enter a prompt:** e.g., "Launch campaign for new product"
3. **Click Generate**
4. **Wait for generation** (30-60 seconds)
5. **Verify:**
   - Campaign created with title and description
   - 4-6 creatives generated
   - Mix of brand library and AI backgrounds
   - Text fits templates (no truncation)

---

## Troubleshooting

### Issue: Edge Functions Failing

**Symptoms:** 500 errors when calling functions

**Solutions:**
1. Check function logs:
   ```bash
   supabase functions logs generate-campaign
   ```

2. Verify environment variables:
   ```bash
   supabase secrets list
   ```

3. Check API keys are valid:
   - OpenAI: https://platform.openai.com/api-keys
   - Replicate: https://replicate.com/account/api-tokens

### Issue: Database Errors

**Symptoms:** "relation does not exist" errors

**Solutions:**
1. Verify migrations applied:
   ```bash
   supabase db diff
   ```

2. Manually apply migrations:
   ```bash
   psql $DATABASE_URL < supabase/migrations/20251201000000_create_campaigns.sql
   psql $DATABASE_URL < supabase/migrations/20251201000001_create_creatives.sql
   psql $DATABASE_URL < supabase/migrations/20251201000002_enhance_brand_settings.sql
   ```

3. Check RLS policies:
   ```sql
   SELECT * FROM pg_policies WHERE tablename IN ('campaigns', 'creatives');
   ```

### Issue: Download Not Working

**Symptoms:** Download button does nothing or errors

**Solutions:**
1. Verify html2canvas installed:
   ```bash
   npm list html2canvas
   ```

2. Check browser console for errors

3. Try different browser (Chrome/Firefox recommended)

4. Check CORS on images:
   - Brand images must be accessible
   - Supabase Storage must allow CORS

### Issue: Images Not Loading

**Symptoms:** Broken image icons in creatives

**Solutions:**
1. Check Supabase Storage bucket exists:
   ```bash
   supabase storage list
   ```

2. Verify bucket is public:
   - Go to Supabase Dashboard → Storage
   - Check "generated-content" bucket
   - Ensure "Public bucket" is enabled

3. Check image URLs are valid:
   ```sql
   SELECT background_image_url FROM creatives LIMIT 5;
   ```

### Issue: Text Generation Fails

**Symptoms:** Empty text fields in creatives

**Solutions:**
1. Check OpenAI API key:
   ```bash
   curl https://api.openai.com/v1/models \
     -H "Authorization: Bearer $OPENAI_API_KEY"
   ```

2. Verify GPT-4o-mini model access:
   - Check OpenAI account has access to gpt-4o-mini
   - Check API usage limits

3. Check function logs for errors:
   ```bash
   supabase functions logs generate-campaign --tail
   ```

---

## Performance Optimization

### Image Generation
- **Parallel generation:** Already implemented (3 variants at once)
- **Caching:** Consider caching visual style summaries
- **CDN:** Use Supabase CDN for faster image delivery

### Database Queries
- **Indexes:** Already created on workspace_id, campaign_id, created_at
- **Pagination:** Implement for large campaign lists
- **Eager loading:** Use Supabase joins to reduce queries

### Frontend
- **Code splitting:** Lazy load Creative Editor
- **Image optimization:** Use WebP format where possible
- **Debouncing:** Already implemented (1s delay on edits)

---

## Monitoring & Maintenance

### Key Metrics to Track
- Campaign generation success rate
- Average generation time
- Creative downloads per campaign
- Edge function invocations
- Database query performance

### Supabase Dashboard
Monitor:
- Database size and growth
- Storage usage
- Edge function invocations
- API request counts
- Error rates

### Logs to Monitor
```bash
# Function logs
supabase functions logs generate-campaign --tail

# Database logs
supabase db logs --tail

# Storage logs
supabase storage logs --tail
```

---

## Rollback Plan

### If Issues Arise

**1. Rollback Frontend:**
```bash
# Revert to previous deployment
git revert HEAD
npm run build
# Deploy previous version
```

**2. Rollback Database:**
```bash
# Create backup first
supabase db dump > backup.sql

# Rollback migrations
supabase db reset
```

**3. Rollback Edge Functions:**
```bash
# Deploy previous version
git checkout previous-commit
supabase functions deploy generate-campaign
```

**4. Disable Pomelli Features:**
- Remove "Campaigns (Pomelli)" from sidebar
- Users can still use old Content Lab
- No data loss (campaigns/creatives remain in database)

---

## Security Checklist

- [ ] RLS policies enabled on all tables
- [ ] Service role key not exposed to frontend
- [ ] API keys stored in Supabase secrets (not in code)
- [ ] CORS configured correctly
- [ ] User authentication required for all routes
- [ ] File upload size limits set
- [ ] Rate limiting on edge functions (if needed)

---

## Next Steps After Deployment

### User Onboarding
1. Create user documentation
2. Add tooltips to UI
3. Create video tutorials
4. Set up in-app help

### Feature Enhancements
1. Template system (different layouts per aspect ratio)
2. Version history for creatives
3. Collaboration features (comments, sharing)
4. Analytics dashboard
5. A/B testing support

### Performance Improvements
1. Implement caching layer
2. Add background job queue
3. Optimize image generation
4. Add progressive image loading

---

## Support & Resources

### Documentation
- Pomelli Flow: `docs/pomelli-style-flow.md`
- Architecture: `docs/pomelli-architecture.md`
- Phase 4 Summary: `docs/PHASE4_COMPLETION_SUMMARY.md`

### Supabase Resources
- Dashboard: https://app.supabase.com
- Docs: https://supabase.com/docs
- Community: https://github.com/supabase/supabase/discussions

### API Documentation
- OpenAI: https://platform.openai.com/docs
- Replicate: https://replicate.com/docs

---

## Deployment Complete! 🎉

Your Pomelli-style system is now live. Users can:
- ✅ Create campaigns from prompts
- ✅ Generate creatives with clean backgrounds
- ✅ Edit text with layout-aware constraints
- ✅ Use brand images as first-class assets
- ✅ Download creatives in multiple sizes
- ✅ Toggle visibility of text elements
- ✅ Generate alternative copy options

**Access the system:**
- Home: `/workspaces/{workspaceId}/home`
- Brand DNA: `/workspaces/{workspaceId}/brand-dna`

Enjoy your new Pomelli-inspired creative workflow!




