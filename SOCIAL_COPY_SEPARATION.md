# Social Copy Separation - Implementation Summary

## Overview

Social media captions have been fully separated from on-image creative text using the v2 types system. This ensures a clean separation of concerns where:

- **On-image text** = Creative visual content (headings, body, CTA on the image)
- **Social copy** = Platform-specific captions that accompany the post

## Architecture

### Data Storage

**Campaign.socialCopy** (JSONB array)
- Stores an array of `SocialCopy` objects
- Each object contains: `{ id, platform, variant, text }`
- Separate from creative visual content
- Lives at the campaign level, not creative level

**CreativeInstance.data** (from v2 types)
- Stores only on-image text fields:
  - `heading_1`, `heading_2`, `body`, `description`, `cta`
  - `image_main`, `icon_main`
- No social caption data

### Database Changes

#### New Migrations

1. **`20251212000000_add_social_copy_to_campaigns.sql`**
   - Adds `social_copy` JSONB column to `campaigns` table
   - Creates GIN index for efficient JSON querying
   - Stores array of SocialCopy objects

2. **`20251212000001_add_caption_to_scheduled_posts.sql`**
   - Adds `caption` text column to `scheduled_posts` table
   - Stores the actual caption text when scheduling a post

#### Updated Types

**`src/integrations/supabase/types.ts`**
- `campaigns.social_copy: Json | null`
- `scheduled_posts.caption: string | null`

## Component Structure

### 1. SocialCopyEditor Component
**Location:** `src/components/SocialCopyEditor.tsx`

**Purpose:** Edit social media captions for each platform

**Features:**
- Tabbed interface (Instagram, Facebook, LinkedIn)
- Live character count
- Variant labels (short, long, standard, etc.)
- Save button with change detection
- Real-time updates

**Usage:**
```tsx
<SocialCopyEditor
  campaignId={campaign.id}
  socialCopy={getSocialCopyFromCampaign(campaign)}
  onUpdate={loadCampaignData}
/>
```

### 2. Social Copy Helpers
**Location:** `src/utils/socialCopyHelpers.ts`

**Functions:**
- `getSocialCopyFromCampaign(campaign)` - Safely parse social copy from JSONB
- `createDefaultSocialCopy(title, description)` - Generate default captions
- `hasSocialCopy(campaign)` - Check if campaign has social copy configured

**Purpose:** Backwards compatibility with v1 campaigns

## Campaign Generation Flow

### When a new campaign is created:

**Edge Function:** `supabase/functions/generate-campaign/index.ts`

1. Fetches brand settings
2. Gets campaign preset definition
3. **Creates initial social copy** for each platform:
   ```typescript
   const socialCopy = [
     {
       id: crypto.randomUUID(),
       platform: 'instagram',
       variant: 'short',
       text: `${offerDetails} 💫\n\n${preset.description}\n\n#hashtags`
     },
     // facebook, linkedin...
   ];
   ```
4. Inserts campaign with `social_copy` field
5. Creates creatives with only on-image text (header_text, cta_text, etc.)

### Initial Social Copy Content

- **Instagram (short):** Description + offer + hashtags
- **Facebook (long):** Longer description + call to action
- **LinkedIn (standard):** Professional description + offer

## Scheduling Flow

### When a campaign is scheduled:

**Function:** `src/actions/scheduling.ts` → `scheduleCampaign()`

1. Fetches campaign including `social_copy` field
2. Parses social copy array
3. For each creative:
   - For each platform:
     - **Finds matching social copy** for that platform
     - Resizes creative image
     - Creates scheduled post with:
       - Image URL
       - **Caption text from social_copy**
       - Platform/variant info
       - Schedule date/time

### Result

Each scheduled post includes:
- `generated_content_id` → Links to creative (for image)
- `caption` → Social media caption text from Campaign.socialCopy
- `platform` → instagram/facebook/linkedin
- `scheduled_date/time` → When to post

## UI Integration

### CampaignDetail Page

**Location:** `src/pages/CampaignDetail.tsx`

**Shows:**
1. **Social Copy Editor** (if campaign has social_copy)
   - Tabbed interface for editing captions
   - Only shown for v2 campaigns
2. **Creatives Grid**
   - Visual preview of creative images
   - On-image text separate from captions

**Conditional Rendering:**
```tsx
{campaign && hasSocialCopy(campaign) && (
  <SocialCopyEditor ... />
)}
```

## Backwards Compatibility

### V1 Campaigns (without social_copy)

- `hasSocialCopy()` returns `false`
- Social Copy Editor is not shown
- Scheduling flow handles missing captions gracefully (empty string)
- No breaking changes to existing campaigns

### Migration Path

To add social copy to an existing v1 campaign:

```typescript
import { createDefaultSocialCopy } from '@/utils/socialCopyHelpers';

const socialCopy = createDefaultSocialCopy(
  campaign.title,
  campaign.description
);

await supabase
  .from('campaigns')
  .update({ social_copy: socialCopy })
  .eq('id', campaign.id);
```

## Type Definitions

### SocialCopy Type
**Location:** `src/types/campaign.ts`

```typescript
export type SocialCopy = {
  id: string;
  platform: 'instagram' | 'facebook' | 'linkedin';
  variant: 'short' | 'long' | 'story' | 'carousel';
  text: string;
};
```

### Campaign Type (v2)
```typescript
export type Campaign = {
  id: string;
  name: string;
  industry: string;
  templatesVersion: 'v1' | 'v2';
  brandSettings: BrandSettings;
  creatives: CreativeInstance[];
  socialCopy: SocialCopy[]; // ← Separate from creatives!
};
```

## Key Benefits

✅ **Separation of Concerns**
- Social captions live in `Campaign.socialCopy`
- On-image text lives in `CreativeInstance.data`
- No confusion between the two

✅ **Platform-Specific Captions**
- Different text for Instagram, Facebook, LinkedIn
- Multiple variants per platform (short, long, etc.)
- Character counts and platform guidelines

✅ **Backwards Compatible**
- V1 campaigns continue to work
- Optional field with safe defaults
- Helper functions handle missing data

✅ **Editable After Creation**
- Users can edit captions in UI
- Changes save to `Campaign.socialCopy`
- Independent of creative image changes

✅ **Proper Scheduling**
- Caption text attached to scheduled posts
- Links social copy to specific platform
- Ready for publishing workflow

## Files Changed/Created

### Created
- ✅ `src/components/SocialCopyEditor.tsx`
- ✅ `src/utils/socialCopyHelpers.ts`
- ✅ `supabase/migrations/20251212000000_add_social_copy_to_campaigns.sql`
- ✅ `supabase/migrations/20251212000001_add_caption_to_scheduled_posts.sql`

### Modified
- ✅ `supabase/functions/generate-campaign/index.ts`
- ✅ `src/pages/CampaignDetail.tsx`
- ✅ `src/actions/scheduling.ts`
- ✅ `src/integrations/supabase/types.ts`

## Testing Checklist

- [ ] Create new campaign → Verify social_copy is generated
- [ ] View campaign detail → See Social Copy Editor
- [ ] Edit social copy → Save changes successfully
- [ ] Schedule campaign → Verify caption is attached to scheduled posts
- [ ] View old v1 campaign → No errors, editor hidden
- [ ] Check database → Verify social_copy JSONB structure
- [ ] Check scheduled_posts → Verify caption field populated

## Next Steps

To fully implement v2 templates with this social copy system:

1. Update creative editing to use `CreativeData` fields
2. Build v2 template renderer that reads from `LayerDefinition`
3. Add industry-specific defaults using `IndustryConfig`
4. Implement brand color mapping using `BrandColorRole`
5. Create v2 template definitions with the new layer system


