# Social Copy Separation - Implementation Complete ✅

## Summary

Social media captions have been fully separated from on-image creative text. The system now uses `Campaign.socialCopy` as the single source of truth for social media captions, while `CreativeData` fields store only on-image text.

---

## 📍 Where Social Copy is Stored

### Database
**Table:** `campaigns`  
**Column:** `social_copy` (JSONB array)

```json
{
  "social_copy": [
    {
      "id": "uuid-1",
      "platform": "instagram",
      "variant": "short",
      "text": "🎉 Special offer!\n\nValentine's Day campaign...\n\n#sale #valentines"
    },
    {
      "id": "uuid-2",
      "platform": "facebook",
      "variant": "long",
      "text": "Check out our Valentine's Day campaign!"
    },
    {
      "id": "uuid-3",
      "platform": "linkedin",
      "variant": "standard",
      "text": "Valentine's Day campaign for professionals."
    }
  ]
}
```

### TypeScript Type
**Location:** `src/types/campaign.ts`

```typescript
export type SocialCopy = {
  id: string;
  platform: 'instagram' | 'facebook' | 'linkedin';
  variant: 'short' | 'long' | 'story' | 'carousel';
  text: string;
};

export type Campaign = {
  // ...
  socialCopy: SocialCopy[];
};
```

---

## ✏️ Where Social Copy is Edited

### UI Component
**Component:** `SocialCopyEditor`  
**Location:** Campaign Detail page (`src/pages/CampaignDetail.tsx`)  
**Path:** `/workspaces/{workspaceId}/campaigns/{campaignId}`

**Features:**
- ✅ Tabbed interface (Instagram, Facebook, LinkedIn)
- ✅ Live character count
- ✅ Variant labels (short, long, standard)
- ✅ Save button with change detection
- ✅ Real-time textarea editing

**User Flow:**
1. User navigates to campaign detail page
2. Social Copy Editor appears (if campaign has social_copy)
3. User switches between platform tabs
4. User edits caption text in textarea
5. User clicks "Save Changes"
6. Caption saved to `campaigns.social_copy`

### Programmatic Access
```typescript
import { supabase } from "@/integrations/supabase/client";

// Read social copy
const { data: campaign } = await supabase
  .from('campaigns')
  .select('social_copy')
  .eq('id', campaignId)
  .single();

// Update social copy
await supabase
  .from('campaigns')
  .update({ social_copy: updatedSocialCopy })
  .eq('id', campaignId);
```

---

## 🎯 How New Campaigns Get Initial SocialCopy[]

### Edge Function
**Function:** `supabase/functions/generate-campaign/index.ts`

### Generation Flow

When `POST /generate-campaign` is called:

```typescript
// 1. Fetch brand settings
const brandSettings = await supabase
  .from('brand_settings')
  .select('*')
  .eq('workspace_id', workspaceId)
  .single();

// 2. Generate initial social copy (one per platform)
const socialCopy = [
  {
    id: crypto.randomUUID(),
    platform: 'instagram',
    variant: 'short',
    text: offerDetails 
      ? `${offerDetails} 💫\n\n${preset.description}\n\n#sale #offer`
      : `${preset.description}\n\n#${brandSettings.brand_name.toLowerCase()}`
  },
  {
    id: crypto.randomUUID(),
    platform: 'facebook',
    variant: 'long',
    text: offerDetails
      ? `🎉 ${offerDetails}\n\n${preset.description}\n\nCheck out our latest campaign!`
      : `${preset.description}\n\nVisit us to learn more!`
  },
  {
    id: crypto.randomUUID(),
    platform: 'linkedin',
    variant: 'standard',
    text: `${preset.description}${offerDetails ? `\n\n${offerDetails}` : ''}`
  }
];

// 3. Create campaign with social copy
await supabase
  .from('campaigns')
  .insert({
    workspace_id: workspaceId,
    title: preset.title,
    description: preset.description,
    social_copy: socialCopy, // ← Stored as JSONB
    // ...
  });
```

### Platform-Specific Formatting

**Instagram (short):**
- Includes emojis
- Hashtags at the end
- Short and punchy

**Facebook (long):**
- More descriptive
- Call to action
- Casual tone

**LinkedIn (standard):**
- Professional tone
- No emojis
- Straightforward

---

## 🔄 Complete Data Flow

```
1. User creates campaign
   ↓
2. Edge function: generate-campaign
   ├─ Fetches brand settings
   ├─ Gets preset definition
   └─ Generates socialCopy[] (3 entries)
   ↓
3. Campaign saved to DB
   └─ campaigns.social_copy = JSONB array
   ↓
4. User views Campaign Detail page
   └─ SocialCopyEditor component renders
   ↓
5. User edits captions
   └─ Changes saved to campaigns.social_copy
   ↓
6. User schedules campaign
   ├─ scheduleCampaign() fetches campaign
   ├─ Reads socialCopy[] from campaign
   ├─ For each platform:
   │  └─ Finds matching social copy
   │  └─ Creates scheduled_post with caption
   └─ scheduled_posts.caption = socialCopy[platform].text
   ↓
7. Post ready for publishing
   └─ Image + Caption attached
```

---

## 🔑 Key Implementation Details

### Backwards Compatibility

**Helper Functions:** `src/utils/socialCopyHelpers.ts`

```typescript
// Safely parse social copy (handles v1 campaigns)
const socialCopy = getSocialCopyFromCampaign(campaign);
// Returns: SocialCopy[] or [] if none

// Check if campaign has social copy
if (hasSocialCopy(campaign)) {
  // Show editor
}

// Create defaults for v1 migration
const defaults = createDefaultSocialCopy(
  campaign.title,
  campaign.description
);
```

### V1 Campaign Handling

- ✅ V1 campaigns without `social_copy` don't break
- ✅ Social Copy Editor hidden for v1 campaigns
- ✅ Scheduling handles missing captions gracefully
- ✅ Helper functions provide safe defaults

### Scheduling Integration

**Function:** `src/actions/scheduling.ts` → `scheduleCampaign()`

```typescript
// Fetch campaign with social copy
const { data: campaign } = await supabase
  .from('campaigns')
  .select('*')
  .eq('id', campaignId)
  .single();

const socialCopyArray = (campaign?.social_copy as any[]) || [];

// For each creative + platform
for (const platformConfig of request.platforms) {
  // Find social copy for this platform
  const socialCopy = socialCopyArray.find(
    (copy) => copy.platform === platformConfig.platform
  );
  const caption = socialCopy?.text || "";

  // Create scheduled post
  await supabase
    .from('scheduled_posts')
    .insert({
      platform: platformConfig.platform,
      caption: caption, // ← Caption from Campaign.socialCopy
      // ...
    });
}
```

---

## 📦 Files Changed/Created

### New Files
- ✅ `src/components/SocialCopyEditor.tsx` - UI component for editing captions
- ✅ `src/utils/socialCopyHelpers.ts` - Helper functions for v1 compatibility
- ✅ `supabase/migrations/20251212000000_add_social_copy_to_campaigns.sql`
- ✅ `supabase/migrations/20251212000001_add_caption_to_scheduled_posts.sql`

### Modified Files
- ✅ `supabase/functions/generate-campaign/index.ts` - Generate initial social copy
- ✅ `src/pages/CampaignDetail.tsx` - Display SocialCopyEditor
- ✅ `src/actions/scheduling.ts` - Use social copy when scheduling
- ✅ `src/integrations/supabase/types.ts` - Add social_copy and caption fields

---

## ✅ Verification

Build Status: **PASSING** ✓
- TypeScript compilation: No errors
- Linter: No errors
- Build: Successful

Database Schema:
- ✅ `campaigns.social_copy` column added (JSONB)
- ✅ `scheduled_posts.caption` column added (text)
- ✅ Indexes created for performance

Type Safety:
- ✅ All components typed with SocialCopy
- ✅ Database types updated in supabase/types.ts
- ✅ Helper functions provide type safety

---

## 🎯 Next Steps

To use this system:

1. **Run migrations** (if not already done):
   ```bash
   supabase db push
   ```

2. **Create a new campaign:**
   - Will automatically generate social_copy[]
   - Edit captions in Campaign Detail page

3. **Schedule the campaign:**
   - Social copy will be attached to scheduled posts
   - Each platform gets its specific caption

4. **Migrate old v1 campaigns** (optional):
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

---

## 📚 Documentation

- **Full Details:** `SOCIAL_COPY_SEPARATION.md`
- **Quick Reference:** `SOCIAL_COPY_QUICK_REFERENCE.md`
- **V2 Types:** `V2_TEMPLATES_SETUP.md`


