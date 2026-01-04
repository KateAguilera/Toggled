# Campaign Workspace Implementation Plan

## Overview

Transform CampaignDetail into a Canva-style workspace for v2 campaigns while maintaining v1 backwards compatibility.

---

## Current State

### CampaignDetail.tsx
- Shows campaign info + grid of creative thumbnails
- Clicking "Edit" navigates to separate CreativeEditor page
- Has SocialCopyEditor component

### CreativeEditor.tsx
- Full-page editor for single creative
- Complex: ~1526 lines with state management, save logic, AI features, color pickers
- Handles text editing, colors, logo positioning, layer overrides

---

## Target State for V2 Campaigns

### Three-Panel Workspace Layout

```
┌─────────────────────────────────────────────────────────────┐
│                        Header Bar                            │
├──────────┬────────────────────────────────┬─────────────────┤
│          │                                 │                 │
│  Left    │         Center Panel            │  Right Panel    │
│  Panel   │                                 │                 │
│          │                                 │                 │
│ Creative │    Live Creative Editor         │  Campaign       │
│  List    │                                 │  Settings       │
│          │    ┌─────────────────────┐      │                 │
│  [▮]     │    │                     │      │  Brand          │
│  [▮]     │    │   Creative Preview  │      │  Settings       │
│  [▮]     │    │                     │      │                 │
│  [▮]     │    └─────────────────────┘      │  Industry       │
│  [▮]     │                                 │  Selector       │
│          │    Text Controls                │                 │
│          │    Color Controls               │  AI Buttons     │
│          │                                 │                 │
│          │                                 │                 │
└──────────┴────────────────────────────────┴─────────────────┘
│                                                               │
│                   Social Copy Editor                          │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

---

## Implementation Approach

### Phase 1: Extract Editor Component (SIMPLIFIED)

**Challenge:** CreativeEditor.tsx is too large to refactor completely in one go.

**Pragmatic Solution:** 
- Keep CreativeEditor.tsx as-is for v1 campaigns
- Create a NEW, simplified `CreativeEditorPanel` component for v2 workspace
- The v2 panel will have core features (text editing, preview) but may not have ALL features initially

**Benefits:**
- Faster implementation
- No risk of breaking v1
- Can iterate on v2 editor over time

---

### Phase 2: Update CampaignDetail for V2

```typescript
// In CampaignDetail.tsx

// Add state for workspace
const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(null);

// Branch rendering based on version
const isV2Campaign = campaign?.templates_version === 'v2';

if (isV2Campaign) {
  return <V2WorkspaceLayout />;
} else {
  return <V1TraditionalLayout />;
}
```

### V2 Workspace Components

1. **Left Panel: Creative List**
   ```typescript
   <CreativesList
     creatives={creatives}
     selectedId={selectedCreativeId}
     onSelect={setSelectedCreativeId}
     campaign={campaign}
     brandSettings={brandSettings}
   />
   ```

2. **Center Panel: Editor**
   ```typescript
   <CreativeEditorPanel
     creative={selectedCreative}
     campaign={campaign}
     brandSettings={brandSettings}
     onSave={handleCreativeSave}
   />
   ```

3. **Right Panel: Campaign Settings**
   ```typescript
   <CampaignSettingsPanel
     campaign={campaign}
     onBrandUpdate={handleBrandUpdate}
     onIndustryUpdate={handleIndustryUpdate}
   />
   ```

4. **Bottom: Social Copy**
   ```typescript
   <SocialCopyEditor
     campaignId={campaign.id}
     socialCopy={getSocialCopyFromCampaign(campaign)}
   />
   ```

---

## Component Structure

### New Components to Create

1. **`src/components/workspace/CreativeEditorPanel.tsx`**
   - Simplified editor for v2 workspace
   - Core features:
     - Preview with UnifiedCreativeRenderer
     - Text editing (header, description, CTA)
     - Save button
   - Optional/Future:
     - Color controls
     - Logo positioning
     - AI enhancement

2. **`src/components/workspace/CreativesList.tsx`**
   - Vertical list of creative thumbnails
   - Click to select
   - Show which is active

3. **`src/components/workspace/CampaignSettingsPanel.tsx`**
   - Brand color inputs
     - Primary, Secondary, Accent, Neutral
   - Industry dropdown
   - AI action buttons (stubs)
   - Save changes

4. **`src/components/workspace/V2WorkspaceLayout.tsx`** (optional)
   - Wrapper component for the three-panel layout
   - Or can be inline in CampaignDetail

---

## Data Flow

### Selected Creative Management

```typescript
// State in CampaignDetail
const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(
  creatives[0]?.id || null
);

// Derived value
const selectedCreative = creatives.find(c => c.id === selectedCreativeId);

// User clicks creative in left panel
<CreativesList onSelect={(id) => setSelectedCreativeId(id)} />

// Center panel re-renders with new creative
<CreativeEditorPanel creative={selectedCreative} />
```

### Brand Settings Updates

```typescript
// Right panel updates brand
const handleBrandUpdate = async (newBrandSettings) => {
  // Save to database
  await supabase
    .from('brand_settings')
    .update(newBrandSettings)
    .eq('workspace_id', workspaceId);
  
  // Update local state
  setBrandSettings(newBrandSettings);
  
  // UnifiedCreativeRenderer automatically applies new branding on re-render
};
```

### Creative Saves

```typescript
// Center panel saves creative
const handleCreativeSave = async (creativeId, updates) => {
  await supabase
    .from('creatives')
    .update(updates)
    .eq('id', creativeId);
  
  // Reload creatives to update thumbnails
  loadCampaignData();
};
```

---

## V1 vs V2 Differences

### V1 Campaigns (templates_version !== 'v2')

**Behavior:**
- Traditional list view with thumbnails
- "Edit" button navigates to `/creatives/:id` (CreativeEditor.tsx)
- Existing flow unchanged
- No workspace layout

**Code:**
```typescript
if (campaign?.templates_version !== 'v2') {
  // Render traditional grid
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {creatives.map(creative => (
        <CreativeCard
          key={creative.id}
          creative={creative}
          onEdit={() => navigate(`/creatives/${creative.id}`)}
        />
      ))}
    </div>
  );
}
```

---

### V2 Campaigns (templates_version === 'v2')

**Behavior:**
- Workspace layout with three panels
- Click creative in left panel → edits in center panel (no navigation)
- Real-time branding updates
- Inline creative editing

**Code:**
```typescript
if (campaign?.templates_version === 'v2') {
  return (
    <div className="grid grid-cols-[300px_1fr_350px] gap-4">
      <CreativesList ... />
      <CreativeEditorPanel ... />
      <CampaignSettingsPanel ... />
    </div>
  );
}
```

---

## Navigation & Redirect

### From Home.tsx After Campaign Generation

```typescript
// In Home.tsx handleGenerate
const response = await fetch('/functions/v1/generate-campaign', { ... });
const { campaign } = await response.json();

// Redirect to CampaignDetail
navigate(`/workspaces/${workspaceId}/campaigns/${campaign.id}`);

// CampaignDetail will automatically show workspace for v2 campaigns
```

### Existing Routes Still Work

- v1 campaigns can still use `/creatives/:id` route
- v2 campaigns can use workspace OR separate editor (both work)
- No breaking changes to routing

---

## Branding Integration

### UnifiedCreativeRenderer Already Handles Branding

```typescript
// In workspace center panel
<UnifiedCreativeRenderer
  creative={selectedCreative}
  campaign={campaign}              // ← Branding applied automatically
  brandSettings={brandSettings}    // ← Based on templates_version
/>
```

### When Brand Settings Change

1. User updates brand settings in right panel
2. `setBrandSettings(newSettings)` updates state
3. React re-renders center panel
4. UnifiedCreativeRenderer receives new brandSettings
5. `applyBrandToTemplate()` applies new colors
6. Preview updates instantly (no creative data changes needed)

---

## Implementation Steps

### Step 1: Create Simplified Editor Panel
- [ ] Create `src/components/workspace/CreativeEditorPanel.tsx`
- [ ] Text editing + preview + save
- [ ] Keep it simple (~200-300 lines)

### Step 2: Create Supporting Components
- [ ] `CreativesList.tsx` - Left panel
- [ ] `CampaignSettingsPanel.tsx` - Right panel

### Step 3: Update CampaignDetail
- [ ] Add v2 branch logic
- [ ] Integrate three panels
- [ ] Keep v1 layout as-is
- [ ] Test both paths

### Step 4: Update Navigation
- [ ] Ensure Home redirects to CampaignDetail after generation
- [ ] Test v1 and v2 flows

### Step 5: Documentation
- [ ] Document workspace usage
- [ ] Note feature parity differences vs full CreativeEditor

---

## Future Enhancements

Once workspace is stable:

1. **Parity Features**
   - Add color controls to workspace editor
   - Add logo positioning
   - Add AI enhancement buttons

2. **Workspace-Only Features**
   - Bulk actions (apply brand to all)
   - Duplicate creative
   - Reorder creatives

3. **Advanced Panels**
   - Collapsible panels
   - Resizable panels
   - Full-screen editor mode

---

## Testing Checklist

- [ ] V2 campaign loads workspace layout
- [ ] Click creative in left panel → updates center panel
- [ ] Edit text → save → updates creative
- [ ] Update brand settings → preview updates
- [ ] Update industry → updates (no immediate effect, for future)
- [ ] Social copy editor still works
- [ ] V1 campaign loads traditional layout
- [ ] V1 "Edit" button navigates to CreativeEditor
- [ ] Home redirect works for v2 campaigns

---

## Risks & Mitigations

### Risk: CreativeEditor too complex to refactor

**Mitigation:** Create simplified v2 panel, keep CreativeEditor for v1

### Risk: Breaking v1 campaigns

**Mitigation:** Clear branch logic, keep v1 path unchanged

### Risk: Workspace too slow with many creatives

**Mitigation:** Virtualize creative list if needed, lazy load non-visible creatives

---

## Summary

This plan takes a pragmatic approach:
- Create NEW simplified components for v2 workspace
- Keep existing CreativeEditor intact for v1
- Clear branching logic in CampaignDetail
- Iterative enhancement over time

Result: V2 campaigns get a modern workspace experience, v1 campaigns work exactly as before.


