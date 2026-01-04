# Creative Editor Refactor - Summary

## ✅ Complete: Social Copy Now Properly Separated

The Creative Editor has been refactored to fully separate social copy from on-image text.

---

## 📍 Which Component Handles Social Copy

**Component:** `src/pages/CreativeEditor.tsx`  
**Route:** `/workspaces/{workspaceId}/campaigns/{campaignId}/creatives/{creativeId}`

This is the page where you edit an individual creative's visual content and settings.

---

## 📖 What It Reads/Writes (V2 Campaigns)

### For Social Copy (Caption):

**Reads From:**
```typescript
campaign.social_copy
  → Extract SocialCopy[] array from JSONB
  → Find Instagram "short" variant
  → Display text in "Social Copy" field
```

**Writes To:**
```typescript
User edits → socialCopyText state
  ↓
Save button clicked
  ↓
Updates Campaign.socialCopy[instagram].text
  ↓
Stored in campaigns.social_copy (JSONB)
```

**State Variables:**
- `socialCopyText` - The caption text being edited
- `socialCopyId` - ID of the SocialCopy entry being edited

**Database Field:**
- `campaigns.social_copy` (JSONB array)

### For On-Image Text:

**Reads From:**
```typescript
creative.header_text
creative.description_text (not currently shown in UI)
creative.cta_text
creative.content_text
```

**Writes To:**
```typescript
User edits → state variables (headerText, ctaText, etc.)
  ↓
Save button clicked
  ↓
Updates creative.header_text, creative.cta_text, etc.
  ↓
Stored in creatives table columns
```

**State Variables:**
- `headerText` - On-image headline
- `descriptionText` - On-image description (not shown in current UI)
- `ctaText` - On-image CTA button text

---

## 🔄 How V1 Campaigns Are Handled

### V1 Campaign (without social_copy):

```tsx
{campaign && getSocialCopyFromCampaign(campaign).length > 0 && (
  // Social Copy field renders here
)}
```

**Behavior:**
- ✅ `getSocialCopyFromCampaign()` returns empty array for v1 campaigns
- ✅ Condition evaluates to `false`
- ✅ Social Copy field is **hidden**
- ✅ No errors thrown
- ✅ On-image text editing still works normally

**Migration Path (optional):**
```typescript
// To add social copy to an existing v1 campaign:
import { createDefaultSocialCopy } from '@/utils/socialCopyHelpers';

const socialCopy = createDefaultSocialCopy(
  campaign.title,
  campaign.description
);

await supabase
  .from('campaigns')
  .update({ social_copy: socialCopy })
  .eq('id', campaign.id);

// Now the Social Copy field will appear in the editor
```

---

## 🎯 Key Changes Made

### 1. Added Campaign Fetching
```typescript
// Load campaign to access social_copy
const { data: campaignData } = await supabase
  .from('campaigns')
  .select('*')
  .eq('id', creative.campaign_id)
  .single();

setCampaign(campaignData);
```

### 2. Separate State for Social Copy
```typescript
// OLD: Was using descriptionText (wrong!)
const [descriptionText, setDescriptionText] = useState("");

// NEW: Dedicated social copy state
const [socialCopyText, setSocialCopyText] = useState("");
const [socialCopyId, setSocialCopyId] = useState<string | null>(null);
```

### 3. Load Social Copy from Campaign
```typescript
const socialCopyArray = getSocialCopyFromCampaign(campaignData);
const instagramCopy = socialCopyArray.find(
  (copy) => copy.platform === 'instagram' && copy.variant === 'short'
);

if (instagramCopy) {
  setSocialCopyText(instagramCopy.text);
  setSocialCopyId(instagramCopy.id);
}
```

### 4. Save to Campaign, Not Creative
```typescript
// Save social copy to Campaign.socialCopy
if (campaign && socialCopyId) {
  const socialCopyArray = getSocialCopyFromCampaign(campaign);
  const updatedSocialCopy = socialCopyArray.map((copy) =>
    copy.id === socialCopyId ? { ...copy, text: socialCopyText } : copy
  );

  await supabase
    .from('campaigns')
    .update({ social_copy: updatedSocialCopy })
    .eq('id', campaign.id);
}
```

### 5. UI Clearly Labels Source
```tsx
<Label htmlFor="social-copy">
  Social Copy
  <span className="text-xs text-muted-foreground">(Instagram)</span>
</Label>
<p className="text-xs text-muted-foreground">
  This caption is saved to the campaign and used when scheduling posts.
</p>
<Textarea
  id="social-copy"
  value={socialCopyText}
  onChange={(e) => setSocialCopyText(e.target.value)}
/>
<div className="text-xs text-muted-foreground">
  <span>{socialCopyText.length} characters</span>
  <span>From Campaign (not on-image)</span>
</div>
```

---

## ✅ Verification Checklist

**No Code Path Where Social Copy Updates Creative:**
- ✅ `descriptionText` is no longer used for social copy
- ✅ Social copy has its own state (`socialCopyText`)
- ✅ Save function writes social copy to `campaigns.social_copy`
- ✅ Save function writes on-image text to `creatives.*_text`
- ✅ No overlap between the two

**On-Image Text Uses Only CreativeData:**
- ✅ `headerText` → `creative.header_text`
- ✅ `ctaText` → `creative.cta_text`
- ✅ `descriptionText` → `creative.description_text` (not shown in UI)
- ✅ Colors and visibility flags → creative columns

**Editor Reflects Separation:**
- ✅ "Social Copy" field labeled as Instagram caption
- ✅ Helper text explains it's from Campaign
- ✅ Character count shown
- ✅ Only appears for v2 campaigns with social_copy
- ✅ Header/CTA fields clearly for on-image text

---

## 📊 Data Separation Summary

| Concern | Storage | Scope | Edited In |
|---------|---------|-------|-----------|
| **Social Captions** | `Campaign.socialCopy` | Campaign-level | Creative Editor (v2) or Campaign Detail |
| **On-Image Text** | `Creative.*_text` fields | Creative-level | Creative Editor |
| **Colors/Themes** | `Creative.*_color` fields | Creative-level | Creative Editor |
| **Visibility** | `Creative.show_*` fields | Creative-level | Creative Editor |

---

## 🎉 Final Result

### Before:
- ❌ "Social Copy" field edited `creative.description_text`
- ❌ Social captions tied to individual creatives
- ❌ Confusion between on-image and social text
- ❌ No access to Campaign.socialCopy in editor

### After:
- ✅ "Social Copy" field edits `campaign.social_copy[instagram].text`
- ✅ Social captions campaign-wide, used when scheduling
- ✅ Clear separation with helpful UI labels
- ✅ Campaign data loaded and accessible
- ✅ Backwards compatible with v1 campaigns

---

## 📝 Documentation

- **Full Details:** `CREATIVE_EDITOR_SOCIAL_COPY_FIX.md`
- **Social Copy System:** `SOCIAL_COPY_SEPARATION.md`
- **Quick Reference:** `SOCIAL_COPY_QUICK_REFERENCE.md`
- **Implementation:** `SOCIAL_COPY_IMPLEMENTATION_SUMMARY.md`


