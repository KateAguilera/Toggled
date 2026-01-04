# Social Copy - Quick Reference

## Where Social Copy is Stored

**Campaign.socialCopy** - Campaign-level JSONB array
```
campaigns table → social_copy column (JSONB)
```

**Structure:**
```typescript
socialCopy: [
  {
    id: "uuid",
    platform: "instagram",
    variant: "short",
    text: "Caption text here..."
  },
  // ...more platforms
]
```

## Where Social Copy is Edited

**UI Component:** `SocialCopyEditor`
- Location: Campaign Detail page
- Shows: Tabbed interface (Instagram/Facebook/LinkedIn)
- Features: Edit captions, character count, save changes

**Programmatic:**
```typescript
import { supabase } from "@/integrations/supabase/client";

await supabase
  .from('campaigns')
  .update({ social_copy: updatedArray })
  .eq('id', campaignId);
```

## How New Campaigns Get Initial SocialCopy[]

**Edge Function:** `generate-campaign/index.ts`

When a campaign is created:
1. Generates 3 default social copy entries (one per platform)
2. Uses campaign description + offer details
3. Platform-specific formatting:
   - **Instagram:** Short + hashtags
   - **Facebook:** Longer + call to action
   - **LinkedIn:** Professional format

**Example:**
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

## Data Flow

```
Campaign Generation
    ↓
Campaign.socialCopy created
    ↓
User views Campaign Detail
    ↓
SocialCopyEditor shows/edits captions
    ↓
User schedules campaign
    ↓
scheduleCampaign() pulls socialCopy
    ↓
scheduled_posts.caption = socialCopy[platform].text
    ↓
Ready for publishing
```

## Accessing Social Copy

```typescript
import { getSocialCopyFromCampaign } from "@/utils/socialCopyHelpers";

const socialCopy = getSocialCopyFromCampaign(campaign);
// Returns: SocialCopy[] or [] if none exists
```

## Key Points

✅ **Separate from creatives** - Lives at campaign level, not creative level
✅ **Platform-specific** - Different captions for each platform
✅ **Editable** - Users can edit after creation
✅ **Backwards compatible** - V1 campaigns without social_copy still work
✅ **Attached to scheduled posts** - Caption field populated when scheduling


