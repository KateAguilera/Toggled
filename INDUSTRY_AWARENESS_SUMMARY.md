# Industry-Aware Campaigns - Quick Summary

## ✅ Complete: Industry-Specific Defaults for V2 Campaigns

V2 templates can now automatically use industry-specific defaults for text, images, and icons.

---

## Where IndustryConfig Lives

**File:** `src/config/industryConfigs.ts`

Contains registry of 6 industries with default content:

| Industry | Heading Example | CTA Example |
|----------|----------------|-------------|
| Hair Salon | "Hair that turns heads" | "Book your chair" |
| Spa | "Relax, reset, renew" | "Book your treatment" |
| Nail Tech | "Nails that glow all week" | "Book your slot" |
| Fitness | "Your goals, our plan" | "Start your journey" |
| Massage | "Melt the stress away" | "Book your session" |
| Beauty | "Glow like never before" | "Book your appointment" |

**Helper Functions:**
- `getIndustryConfig(id)` - Get config by ID
- `getAllIndustries()` - Get all configs (for dropdowns)
- `getIndustryName(id)` - Get display name

---

## Where IndustryConfig Is Applied

**File:** `supabase/functions/generate-campaign/index.ts`

Applied during campaign generation in the edge function:

```typescript
// 1. Load industry config (v2 only)
const industryConfig = templatesVersion === 'v2' 
  ? INDUSTRY_CONFIGS[industry] 
  : undefined;

// 2. For each creative
const isV2Template = template.layout_type === 'monthly_reset_running_on_fumes';

// 3. Apply industry defaults (v2 campaign + v2 template only)
if (templatesVersion === 'v2' && isV2Template && industryConfig) {
  headerText = industryConfig.textDefaults?.heading_1 || headerText;
  ctaText = industryConfig.textDefaults?.cta || ctaText;
}
```

---

## Behavior for Different Scenarios

### ✅ V2 Campaign with Recognized Industry (e.g., 'hair_salon')

**Setup:**
- Campaign: `templatesVersion: 'v2'`, `industry: 'hair_salon'`
- Template: `monthly_reset_running_on_fumes` (v2)

**Behavior:**
- Industry config loaded ✅
- Industry defaults applied to v2 template ✅
- Header: "Hair that turns heads"
- CTA: "Book your chair"

**Console:**
```
[generate-campaign] Using industry config for: Hair Salon / Stylist
[generate-campaign] Applying industry defaults to v2 template: monthly_reset_running_on_fumes
```

---

### ✅ V2 Campaign with Unknown Industry

**Setup:**
- Campaign: `templatesVersion: 'v2'`, `industry: 'unknown_industry'`
- Template: `monthly_reset_running_on_fumes` (v2)

**Behavior:**
- Industry config lookup fails (returns undefined)
- Falls back to preset defaults ✅
- Header: "RUNNING ON FUMES?" (preset default)
- CTA: "IT'S TIME FOR A RESET." (preset default)

**Console:**
```
[generate-campaign] V2 campaign but no industry config found for: unknown_industry
```

---

### ✅ V1 Campaign (Any Industry)

**Setup:**
- Campaign: `templatesVersion: 'v1'`, `industry: 'hair_salon'`
- Template: Any v1 template

**Behavior:**
- Industry config **not consulted** ✅
- Preset defaults used directly
- No industry logic executed
- **Backwards compatible** - works exactly as before

**Console:**
```
[generate-campaign] Creating creative 1/3: teaser
```

---

## Database Schema

**Migration:** `supabase/migrations/20251212000002_add_industry_and_templates_version_to_campaigns.sql`

**New Fields in `campaigns` Table:**
- `industry` (text, default: 'general')
- `templates_version` (text, default: 'v1', CHECK: 'v1' or 'v2')

**Indexes:**
- `idx_campaigns_industry`
- `idx_campaigns_templates_version`

---

## UI Integration

**File:** `src/pages/Home.tsx`

**New Form Fields:**

1. **Industry Selector:**
   - Dropdown with 6 industries + "General"
   - Populated from `getAllIndustries()`

2. **Template Version Selector:**
   - Radio buttons: V1 (Classic) vs V2 (Industry-aware)
   - Default: V1 for backwards compatibility

3. **Preview Enhancement:**
   - Shows industry name when v2 + specific industry selected
   - "V2 templates will use industry-specific defaults"

**State:**
```typescript
const [selectedIndustry, setSelectedIndustry] = useState<string>('general');
const [templatesVersion, setTemplatesVersion] = useState<'v1' | 'v2'>('v1');
```

**Request:**
```typescript
fetch('/functions/v1/generate-campaign', {
  body: JSON.stringify({
    workspaceId,
    presetId,
    industry: selectedIndustry,      // NEW
    templatesVersion: templatesVersion, // NEW
  }),
});
```

---

## Key Design Decisions

### 1. Industry as Free-Form String
- **Why:** Allows custom industries without code changes
- **How:** `getIndustryConfig()` safely handles unknown industries
- **Result:** Graceful fallback to preset defaults

### 2. V2-Only Application
- **Why:** Maintains v1 backwards compatibility
- **How:** Industry logic guarded by `templatesVersion === 'v2'`
- **Result:** No changes to existing v1 campaigns

### 3. Template-Level Check
- **Why:** Not all templates support industry customization
- **How:** `isV2Template` checks for v2-capable templates
- **Result:** Only v2 templates get industry defaults

### 4. Override, Not Replace
- **Why:** Preset structure remains intact
- **How:** Industry defaults **override** specific fields
- **Result:** Campaigns still follow preset flow

---

## Console Logging

### V2 + Industry
```
[generate-campaign] Request: { industry: 'spa', templatesVersion: 'v2' }
[generate-campaign] Using industry config for: Spa / Wellness
[generate-campaign] Applying industry defaults to v2 template: monthly_reset_running_on_fumes
[generate-campaign] Industry-applied text - header: "Relax, reset, renew", cta: "Book your treatment"
```

### V2 + Unknown
```
[generate-campaign] V2 campaign but no industry config found for: custom
```

### V1 (No Industry Logic)
```
[generate-campaign] Creating creative 1/3: teaser
```

---

## Quick Test

### Test V2 with Industry

1. Open campaign creation
2. Select "V2 Templates"
3. Select "Spa / Wellness"
4. Choose "Monthly Reset" preset
5. Generate campaign
6. ✅ Verify: Header = "Relax, reset, renew", CTA = "Book your treatment"

### Test V1 (Backwards Compatibility)

1. Select "V1 Templates (Classic)"
2. Generate campaign
3. ✅ Verify: Works exactly as before, no changes

---

## Adding a New Industry

**Quick Steps:**

1. Add to `src/config/industryConfigs.ts`:
   ```typescript
   yoga_studio: {
     id: 'yoga_studio',
     name: 'Yoga Studio',
     textDefaults: {
       heading_1: 'Find your flow',
       cta: 'Book your mat',
     },
   }
   ```

2. Add to `supabase/functions/generate-campaign/index.ts`:
   ```typescript
   const INDUSTRY_CONFIGS = {
     // ... existing
     yoga_studio: { /* same as above */ },
   };
   ```

3. Test in UI - new industry appears in dropdown!

---

## Files Modified/Created

### Created
- ✅ `src/config/industryConfigs.ts`
- ✅ `supabase/migrations/20251212000002_add_industry_and_templates_version_to_campaigns.sql`

### Modified
- ✅ `supabase/functions/generate-campaign/index.ts`
- ✅ `src/integrations/supabase/types.ts`
- ✅ `src/pages/Home.tsx`

### Documentation
- ✅ `INDUSTRY_AWARENESS.md` - Complete guide
- ✅ `INDUSTRY_AWARENESS_SUMMARY.md` - This file

---

## Verification

✅ **TypeScript:** Compiles cleanly  
✅ **Build:** Successful  
✅ **V1 Compatibility:** Maintained  
✅ **V2 Functionality:** Industry defaults applied  
✅ **Graceful Fallback:** Unknown industries handled  

---

## Summary

**Result:** V2 campaigns can now automatically use industry-specific defaults for messaging, making creatives more relevant out-of-the-box. V1 campaigns work exactly as before.

**6 Industries Built-in:**
- Hair Salon / Stylist
- Spa / Wellness
- Nail Technician
- Fitness / Personal Training
- Massage Therapy
- Beauty / Makeup Artist

**Easy to Extend:** Add new industries in 2 files, test in UI immediately.

See `INDUSTRY_AWARENESS.md` for complete implementation details.


