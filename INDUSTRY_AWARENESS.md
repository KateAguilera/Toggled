# Industry-Aware Campaign System

## Overview

The v2 templates system now supports industry-specific defaults. When generating a v2 campaign, creative content (heading, CTA, body text, images, icons) can be automatically populated based on the campaign's industry setting.

V1 campaigns and templates continue to work exactly as before with no changes.

---

## Industry Configuration Registry

**File:** `src/config/industryConfigs.ts`

This file defines the industry configuration registry with default content for each industry:

```typescript
export const industryConfigs: Record<string, IndustryConfig> = {
  hair_salon: {
    id: 'hair_salon',
    name: 'Hair Salon / Stylist',
    textDefaults: {
      heading_1: 'Hair that turns heads',
      heading_2: 'New look, new you',
      cta: 'Book your chair',
      body: 'Expert cuts, colors, and styling for every occasion.',
    },
    iconDefaults: { icon_main: 'scissors' },
    imageDefaults: { image_main: 'stock/hair_salon_01.jpg' },
  },
  spa: { /* ... */ },
  nail_tech: { /* ... */ },
  fitness: { /* ... */ },
  massage: { /* ... */ },
  beauty: { /* ... */ },
};
```

### Available Industries

| Industry ID | Display Name | Default Heading | Default CTA |
|------------|--------------|-----------------|-------------|
| `hair_salon` | Hair Salon / Stylist | "Hair that turns heads" | "Book your chair" |
| `spa` | Spa / Wellness | "Relax, reset, renew" | "Book your treatment" |
| `nail_tech` | Nail Technician | "Nails that glow all week" | "Book your slot" |
| `fitness` | Fitness / Personal Training | "Your goals, our plan" | "Start your journey" |
| `massage` | Massage Therapy | "Melt the stress away" | "Book your session" |
| `beauty` | Beauty / Makeup Artist | "Glow like never before" | "Book your appointment" |

### Helper Functions

**`getIndustryConfig(industryId)`**
- Returns the IndustryConfig for the given ID, or undefined if not found
- Type-safe lookup

**`getAllIndustries()`**
- Returns array of all industry configs
- Used to populate UI dropdowns

**`getIndustryName(industryId)`**
- Returns the display name for an industry
- Falls back to the ID if not found

**`isValidIndustry(industryId)`**
- Checks if an industry ID exists in the registry

---

## Database Schema

### New Columns in `campaigns` Table

**Migration:** `supabase/migrations/20251212000002_add_industry_and_templates_version_to_campaigns.sql`

**Columns Added:**
- `industry` (text, default: 'general') - Industry/vertical identifier
- `templates_version` (text, default: 'v1') - Template system version ('v1' or 'v2')

**Indexes:**
- `idx_campaigns_industry` - For filtering by industry
- `idx_campaigns_templates_version` - For filtering by version

---

## Campaign Generation Flow

### Where IndustryConfig Is Applied

**File:** `supabase/functions/generate-campaign/index.ts`

The industry configuration is applied during campaign generation in the edge function.

### Request Parameters

The `/functions/v1/generate-campaign` endpoint now accepts:

```typescript
{
  workspaceId: string;
  type: 'preset';
  presetId: string;
  offerDetails?: string;
  industry?: string;           // NEW: Industry ID (defaults to 'general')
  templatesVersion?: 'v1' | 'v2'; // NEW: Template version (defaults to 'v1')
}
```

### Generation Logic

```typescript
// 1. Resolve industry config (for v2 campaigns only)
const industryConfig = templatesVersion === 'v2' 
  ? INDUSTRY_CONFIGS[industry] 
  : undefined;

// 2. For each creative in the preset
for (const template of preset.creatives) {
  // Check if this is a v2 template
  const isV2Template = template.layout_type === 'monthly_reset_running_on_fumes';
  
  // Start with preset defaults
  let headerText = template.defaultHeader;
  let ctaText = template.defaultCta;
  
  // 3. Apply industry defaults for v2 campaigns + v2 templates
  if (templatesVersion === 'v2' && isV2Template && industryConfig) {
    headerText = industryConfig.textDefaults?.heading_1 || headerText;
    ctaText = industryConfig.textDefaults?.cta || ctaText;
  }
  
  // 4. Create creative with resolved text
  await supabase.from('creatives').insert({
    campaign_id: campaign.id,
    layout_type: template.layout_type,
    header_text: headerText,
    cta_text: ctaText,
    // ...
  });
}
```

### Key Points

- Industry configs are **only** consulted for v2 campaigns (`templatesVersion === 'v2'`)
- Industry defaults are **only** applied to v2 templates (currently `monthly_reset_running_on_fumes`)
- Industry defaults **override** preset defaults, but preset structure remains
- If no industry config is found, falls back to preset defaults

---

## Behavior for Different Scenarios

### Scenario 1: V2 Campaign with Recognized Industry

**Setup:**
- Campaign: `templatesVersion: 'v2'`, `industry: 'hair_salon'`
- Template: `monthly_reset_running_on_fumes` (v2 template)

**Behavior:**
1. Industry config for 'hair_salon' is loaded
2. Text defaults from industry config override preset defaults:
   - `heading_1`: "Hair that turns heads"
   - `cta`: "Book your chair"
3. Creative is created with industry-specific text

**Console Logs:**
```
[generate-campaign] Using industry config for: Hair Salon / Stylist
[generate-campaign] Applying industry defaults to v2 template: monthly_reset_running_on_fumes
[generate-campaign] Industry-applied text - header: "Hair that turns heads", cta: "Book your chair"
```

**Result:** Creative has hair salon-specific messaging

---

### Scenario 2: V2 Campaign with Unknown Industry

**Setup:**
- Campaign: `templatesVersion: 'v2'`, `industry: 'custom_industry'`
- Template: `monthly_reset_running_on_fumes` (v2 template)

**Behavior:**
1. Industry config lookup fails (returns undefined)
2. Falls back to preset defaults:
   - `heading_1`: "RUNNING ON FUMES?"
   - `cta`: "IT'S TIME FOR A RESET."
3. Creative is created with preset defaults

**Console Logs:**
```
[generate-campaign] V2 campaign but no industry config found for: custom_industry
```

**Result:** Creative uses preset defaults (no industry customization)

---

### Scenario 3: V1 Campaign (Any Industry)

**Setup:**
- Campaign: `templatesVersion: 'v1'`, `industry: 'hair_salon'`
- Template: Any v1 template (e.g., `valentines_lovemode_card`)

**Behavior:**
1. Industry config lookup is **skipped** (v1 campaigns ignore industry)
2. Preset defaults are used directly
3. No industry logic is executed

**Console Logs:**
```
[generate-campaign] Creating creative 1/3: teaser
```

**Result:** Creative uses preset defaults (backwards compatible, no changes)

---

### Scenario 4: V2 Campaign with V1 Template

**Setup:**
- Campaign: `templatesVersion: 'v2'`, `industry: 'spa'`
- Template: `valentines_lovemode_card` (v1 template)

**Behavior:**
1. Industry config is loaded for v2 campaign
2. Template is checked: `isV2Template = false`
3. Industry defaults are **not applied** (only for v2 templates)
4. Preset defaults are used

**Console Logs:**
```
[generate-campaign] Using industry config for: Spa / Wellness
[generate-campaign] Creating creative 1/3: teaser
```

**Result:** Creative uses preset defaults (industry awareness requires v2 template)

---

## UI Integration

### Campaign Creation Form

**File:** `src/pages/Home.tsx`

The campaign creation form now includes:

1. **Industry Selector**
   - Dropdown populated from `getAllIndustries()`
   - Default: "General (No specific defaults)"
   - Shows industry display name

2. **Template System Version Selector**
   - Radio buttons: V1 (Classic) or V2 (Industry-aware, Brand colors)
   - Default: V1 for backwards compatibility

3. **Preview Enhancement**
   - Shows selected industry name when v2 + specific industry selected
   - Indicates that industry-specific defaults will be applied

### UI Flow

```typescript
// State
const [selectedIndustry, setSelectedIndustry] = useState<string>('general');
const [templatesVersion, setTemplatesVersion] = useState<'v1' | 'v2'>('v1');

// Form submission
const handleGenerate = async () => {
  await fetch('/functions/v1/generate-campaign', {
    body: JSON.stringify({
      workspaceId,
      presetId: selectedPreset,
      industry: selectedIndustry,
      templatesVersion: templatesVersion,
    }),
  });
};
```

---

## Type Safety

### Campaign.industry Type

The `Campaign.industry` field is defined as `string` in `src/types/campaign.ts`:

```typescript
export type Campaign = {
  id: string;
  name: string;
  industry: string; // Free-form string, matches industryConfigs keys by convention
  templatesVersion: 'v1' | 'v2';
  brandSettings: BrandSettings;
  creatives: CreativeInstance[];
  socialCopy: SocialCopy[];
};
```

### Why String Instead of Union Type?

- **Flexibility:** Allows custom industries without code changes
- **Graceful Degradation:** Unknown industries fall back to preset defaults
- **Helper Function:** `getIndustryConfig()` provides safe lookup with undefined handling

---

## Extending the System

### Adding a New Industry

1. **Add to `industryConfigs`:**
   ```typescript
   // src/config/industryConfigs.ts
   export const industryConfigs: Record<string, IndustryConfig> = {
     // ... existing industries
     yoga_studio: {
       id: 'yoga_studio',
       name: 'Yoga Studio',
       textDefaults: {
         heading_1: 'Find your flow',
         cta: 'Book your mat',
       },
       iconDefaults: { icon_main: 'om' },
       imageDefaults: { image_main: 'stock/yoga_01.jpg' },
     },
   };
   ```

2. **Add to Edge Function:**
   ```typescript
   // supabase/functions/generate-campaign/index.ts
   const INDUSTRY_CONFIGS: Record<string, any> = {
     // ... existing industries
     yoga_studio: {
       id: 'yoga_studio',
       name: 'Yoga Studio',
       textDefaults: { /* same as above */ },
     },
   };
   ```

3. **Test:**
   - Select "Yoga Studio" in UI
   - Generate v2 campaign
   - Verify yoga-specific defaults applied

---

### Creating More V2 Templates

To make additional templates industry-aware:

1. **Set `templateVersion: 'v2'` in template definition**
   ```typescript
   // src/config/creativeTemplates.ts
   'my_new_template': {
     id: 'my_new_template',
     templateVersion: 'v2', // Mark as v2
     layers: [ /* ... */ ],
   }
   ```

2. **Update generation logic to recognize the template**
   ```typescript
   // supabase/functions/generate-campaign/index.ts
   const isV2Template = 
     template.layout_type === 'monthly_reset_running_on_fumes' ||
     template.layout_type === 'my_new_template'; // Add here
   ```

3. **Map industry defaults to template fields**
   - Decide which `textDefaults` map to which creative fields
   - Update creative insertion logic accordingly

---

## Console Logging

The system includes detailed logging for debugging:

### V2 Campaign with Industry
```
[generate-campaign] Request: { ..., industry: 'spa', templatesVersion: 'v2' }
[generate-campaign] Using industry config for: Spa / Wellness
[generate-campaign] Creating creative 1/5: teaser
[generate-campaign] Applying industry defaults to v2 template: monthly_reset_running_on_fumes
[generate-campaign] Industry-applied text - header: "Relax, reset, renew", cta: "Book your treatment"
```

### V2 Campaign without Industry Config
```
[generate-campaign] Request: { ..., industry: 'unknown', templatesVersion: 'v2' }
[generate-campaign] V2 campaign but no industry config found for: unknown
[generate-campaign] Creating creative 1/5: teaser
```

### V1 Campaign (No Industry Logic)
```
[generate-campaign] Request: { ..., industry: 'spa', templatesVersion: 'v1' }
[generate-campaign] Creating creative 1/5: teaser
```

---

## Testing Guide

### Test V2 with Industry

1. **Setup:**
   - Open campaign creation form
   - Select "V2 Templates"
   - Select "Hair Salon / Stylist"
   - Choose "Monthly Reset" preset

2. **Generate:**
   - Click "Generate Campaign"
   - Wait for completion

3. **Verify:**
   - Open campaign detail
   - Click "Edit Creative" on `monthly_reset_running_on_fumes`
   - Check header text: Should be "Hair that turns heads"
   - Check CTA: Should be "Book your chair"

---

### Test V2 without Industry

1. **Setup:**
   - Select "V2 Templates"
   - Select "General (No specific defaults)"
   - Choose "Monthly Reset" preset

2. **Generate:**
   - Click "Generate Campaign"

3. **Verify:**
   - Check header text: Should be preset default "RUNNING ON FUMES?"
   - Check CTA: Should be "IT'S TIME FOR A RESET."

---

### Test V1 (Backwards Compatibility)

1. **Setup:**
   - Select "V1 Templates (Classic)"
   - Any industry (doesn't matter)
   - Choose "Valentine's Glow" preset

2. **Generate:**
   - Click "Generate Campaign"

3. **Verify:**
   - All creatives use preset defaults
   - No industry logic applied
   - Works exactly as before

---

## Files Modified/Created

### Created
- ✅ `src/config/industryConfigs.ts` - Industry configuration registry
- ✅ `supabase/migrations/20251212000002_add_industry_and_templates_version_to_campaigns.sql` - Database schema

### Modified
- ✅ `supabase/functions/generate-campaign/index.ts` - Industry-aware generation logic
- ✅ `src/integrations/supabase/types.ts` - Added industry and templates_version fields
- ✅ `src/pages/Home.tsx` - Added industry and template version selection UI

### Documentation
- ✅ `INDUSTRY_AWARENESS.md` - This file (complete documentation)

---

## Summary

The industry-awareness system allows v2 campaigns to automatically customize creative content based on the business type:

- ✅ **6 Built-in Industries:** Hair salon, spa, nail tech, fitness, massage, beauty
- ✅ **V2 Only:** Industry logic only applies to v2 campaigns and v2 templates
- ✅ **Backwards Compatible:** V1 campaigns work exactly as before
- ✅ **Graceful Fallback:** Unknown industries use preset defaults
- ✅ **Extensible:** Easy to add new industries
- ✅ **Type-Safe:** Helper functions for safe lookups
- ✅ **UI Integration:** Dropdowns for industry and template version selection

**Result:** Users can now generate campaigns tailored to their specific industry with appropriate messaging, icons, and imagery automatically applied.


