# Creative Editor - Social Copy Refactoring

## Problem

The Creative Editor page had a "Social Copy" field that was incorrectly tied to `creative.description_text` instead of `Campaign.socialCopy`. This meant:

- ❌ Social captions were stored on the creative (wrong)
- ❌ Editing "social copy" updated on-image description text
- ❌ No connection to Campaign.socialCopy where captions should live
- ❌ Confusion between on-image text and social media captions

## Solution

Refactored the Creative Editor to properly separate social copy from on-image text.

---

## What Changed

### Component: `src/pages/CreativeEditor.tsx`

#### New State Variables

```typescript
// Social copy state (separate from on-image text)
const [socialCopyText, setSocialCopyText] = useState("");
const [socialCopyId, setSocialCopyId] = useState<string | null>(null);
```

#### New Data Loading

**Before:**
```typescript
// Only loaded creative
const { data } = await supabase.from('creatives').select('*').eq('id', creativeId).single();
```

**After:**
```typescript
// Load creative AND campaign
const { data } = await supabase.from('creatives').select('*').eq('id', creativeId).single();
const { data: campaignData } = await supabase.from('campaigns').select('*').eq('id', data.campaign_id).single();

// Extract social copy from campaign
const socialCopyArray = getSocialCopyFromCampaign(campaignData);
const instagramCopy = socialCopyArray.find(
  (copy) => copy.platform === 'instagram' && copy.variant === 'short'
);
setSocialCopyText(instagramCopy?.text || '');
setSocialCopyId(instagramCopy?.id || null);
```

#### Updated Save Function

**Before:**
```typescript
await supabase.from('creatives').update({
  description_text: descriptionText, // ← Wrong! This is social copy
  // ...
});
```

**After:**
```typescript
// Save creative (on-image text only)
await supabase.from('creatives').update({
  header_text: headerText,
  description_text: descriptionText, // Now this is just on-image description
  cta_text: ctaText,
  // ...
});

// Save social copy separately to Campaign.socialCopy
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

#### Updated UI

**Before:**
```tsx
<Label htmlFor="description">Social Copy</Label>
<Textarea
  id="description"
  value={descriptionText}  // ← Wrong! This is creative.description_text
  onChange={(e) => setDescriptionText(e.target.value)}
/>
```

**After:**
```tsx
{campaign && getSocialCopyFromCampaign(campaign).length > 0 && (
  <div className="space-y-2">
    <Label htmlFor="social-copy">
      Social Copy
      <span className="text-xs text-muted-foreground">(Instagram)</span>
    </Label>
    <p className="text-xs text-muted-foreground">
      This caption is saved to the campaign and used when scheduling posts.
    </p>
    <Textarea
      id="social-copy"
      value={socialCopyText}  // ← Correct! From Campaign.socialCopy
      onChange={(e) => setSocialCopyText(e.target.value)}
    />
    <div className="text-xs text-muted-foreground">
      <span>{socialCopyText.length} characters</span>
      <span>From Campaign (not on-image)</span>
    </div>
  </div>
)}
```

---

## Data Flow Now

### Old (Broken) Flow:
```
User edits "Social Copy" field
    ↓
Updates descriptionText state
    ↓
Save button clicked
    ↓
Updates creative.description_text
    ↓
❌ Wrong! This is on-image text, not social caption
```

### New (Fixed) Flow:
```
Page Load:
  1. Load creative from database
  2. Load campaign from database (using creative.campaign_id)
  3. Extract Instagram social copy from Campaign.socialCopy
  4. Display in "Social Copy" field

User edits "Social Copy" field:
  1. Updates socialCopyText state (separate from descriptionText)
  2. Save button clicked
  3. Updates Campaign.socialCopy[instagram].text
  ✅ Correct! Social caption saved to campaign

On-image description_text:
  - Stays separate
  - Not shown in current UI (could be added later if needed)
```

---

## Behavior by Campaign Version

### V2 Campaigns (with Campaign.socialCopy)

- ✅ Social Copy field appears
- ✅ Reads from Campaign.socialCopy (Instagram short variant)
- ✅ Saves to Campaign.socialCopy
- ✅ Character count shown
- ✅ Label indicates "(Instagram)" and "From Campaign (not on-image)"

### V1 Campaigns (without Campaign.socialCopy)

- ✅ Social Copy field is hidden (conditional rendering)
- ✅ No errors or breaking changes
- ✅ On-image text still works normally

---

## What Each Field Means Now

| Field | State Variable | Stored In | Purpose |
|-------|---------------|-----------|---------|
| **Header Text** | `headerText` | `creative.header_text` | On-image headline |
| **Social Copy** | `socialCopyText` | `campaign.social_copy[].text` | Instagram caption for social post |
| **CTA Text** | `ctaText` | `creative.cta_text` | On-image call-to-action |
| ~~Description~~ | `descriptionText` | `creative.description_text` | (Not shown in UI, available for future use) |

---

## Summary

### ✅ What Now Works Correctly

1. **Social Copy is Campaign-level**
   - Stored in `Campaign.socialCopy`
   - Shared across all creatives in the campaign
   - Used when scheduling posts

2. **On-Image Text is Creative-level**
   - Stored in `creative.header_text`, `creative.cta_text`, etc.
   - Specific to each creative
   - Rendered on the image itself

3. **No More Confusion**
   - "Social Copy" field clearly labeled as Instagram caption
   - Helper text explains it's from Campaign (not on-image)
   - Character count helps users stay within limits

4. **Backwards Compatible**
   - V1 campaigns without social_copy still work
   - Conditional rendering prevents errors
   - Helper functions handle missing data gracefully

### 🎯 Result

- Social copy = `Campaign.socialCopy` ✅
- On-image text = `CreativeData` fields ✅
- Editor reflects this separation ✅
- No code path where editing caption updates creative data ✅

---

## Testing

To verify this works:

1. **Create a new v2 campaign**
   - Social copy should be auto-generated
   
2. **Edit a creative from that campaign**
   - Social Copy field should appear
   - Should show Instagram caption from campaign
   
3. **Edit the Social Copy field**
   - Type new text
   - Click Save
   - Verify it saves to `campaigns.social_copy` (not `creatives.description_text`)
   
4. **Schedule the campaign**
   - Social copy should be attached to scheduled posts
   - Caption should match what was edited

5. **Try with a v1 campaign**
   - Social Copy field should be hidden
   - No errors should occur


