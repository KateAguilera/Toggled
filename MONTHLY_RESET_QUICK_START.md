# Monthly Reset Campaign - Quick Start Guide

## ✅ Implementation Complete

The Monthly Reset campaign has been fully integrated into the platform with 5 brand-customizable templates.

## 📁 Files Modified

### Frontend
1. **`src/config/creativeTemplates.ts`** - Added 5 new template definitions
2. **`src/config/campaignPresets.ts`** - Added Monthly Reset campaign preset

### Backend
3. **`supabase/functions/generate-campaign/index.ts`** - Added Monthly Reset to backend presets

## 🎨 Campaign Templates

### 1. Take What You Need
- **ID**: `monthly_reset_take_what_you_need`
- **Style**: Paper flyer with tear-off service strips
- **Editable**: Header text
- **Colors**: Primary background, Secondary paper strips

### 2. Running On Fumes
- **ID**: `monthly_reset_running_on_fumes`
- **Style**: Burnout awareness with decorative blob
- **Editable**: Header text, CTA text
- **Colors**: Primary background, Secondary accents

### 3. Pick Your Vibe
- **ID**: `monthly_reset_pick_your_vibe`
- **Style**: Split A/B voting interface
- **Editable**: Header text, CTA text, Image A
- **Colors**: Primary left side, Secondary right side

### 4. Fresh Feeling
- **ID**: `monthly_reset_fresh_feeling`
- **Style**: Polaroid rotated photo
- **Editable**: Header text, Image, Caption
- **Colors**: Primary background

### 5. Time Is Ticking
- **ID**: `monthly_reset_time_is_ticking`
- **Style**: Clock with urgency messaging
- **Editable**: Header text, CTA text
- **Colors**: Primary background, Secondary clock

## 🎯 How to Use

### Step 1: Access Campaigns
```
Navigate to: Workspaces → [Your Workspace] → Campaigns
```

### Step 2: Create New Campaign
1. Click **"New Campaign"** or **"Create Campaign"**
2. Select **"Monthly Reset"** from preset options
3. (Optional) Add custom offer details
4. Click **"Generate Campaign"**

### Step 3: Customize Creatives
The system will generate 5 creatives. For each creative:
1. Click the creative to open the editor
2. **Edit Text**: Change headlines, CTAs, captions
3. **Upload Images**: Add photos for templates 3 & 4
4. **Customize Colors**: Override brand colors if needed
5. **Toggle Visibility**: Show/hide logo, headlines, etc.

### Step 4: Schedule or Download
1. Review all 5 creatives
2. Click **"Schedule Campaign"** to plan posts
3. Or download individual creatives as PNG

## 🎨 Color Customization

### Automatic Brand Colors
When a campaign is generated, colors automatically map to your brand settings:

- **Primary Color** (`cta_bg_color`) → Main backgrounds
- **Secondary Color** (`header_color`) → Accent elements, cards
- **Text Colors** → Automatically contrasted for readability

### Color Priority
1. **Brand color** (if set in brand settings)
2. **Template fallback** (original design colors)
3. **Default** (system default)

### Override Colors
In the creative editor, you can:
- Change header color
- Change CTA background color
- Change CTA text color
- Colors update in real-time

## 🧪 Testing Checklist

### Visual Testing
- [ ] Navigate to Campaigns page
- [ ] Create new Monthly Reset campaign
- [ ] Verify all 5 creatives render correctly
- [ ] Check brand colors apply automatically
- [ ] Test text editing (header, CTA, captions)
- [ ] Test image upload (templates 3 & 4)
- [ ] Test color customization
- [ ] Verify logo appears when enabled

### Functional Testing
- [ ] Campaign saves to database
- [ ] Creatives load from database
- [ ] Edit changes persist
- [ ] Colors update in real-time
- [ ] Export/download works
- [ ] Schedule campaign works

### Responsive Testing
- [ ] Templates scale correctly at different zoom levels
- [ ] Text doesn't overflow containers
- [ ] Images maintain aspect ratio
- [ ] UI is usable on tablet/mobile

## 🐛 Common Issues & Solutions

### Issue: Campaign doesn't appear in preset list
**Solution**: Clear browser cache or hard refresh (Cmd+Shift+R / Ctrl+Shift+R)

### Issue: Templates show "Template Not Found"
**Solution**: 
1. Check browser console for errors
2. Verify template IDs match in `campaignPresets.ts` and `creativeTemplates.ts`
3. Restart dev server if in development

### Issue: Colors don't apply
**Solution**:
1. Ensure brand settings are configured with primary/secondary colors
2. Check that `brand_settings` table has `primary_colour` and `secondary_colour`
3. Colors may be null initially - this is correct (uses fallbacks)

### Issue: Images don't upload
**Solution**:
1. Check Supabase storage is configured
2. Verify `brand-assets` bucket exists
3. Check RLS policies allow uploads

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Backend Functions (if modified)
```bash
npx supabase functions deploy generate-campaign
```

### Production
```bash
npm run build
# Deploy to your hosting platform
```

## 📊 Database Schema

Creatives are stored in the `creatives` table with these key fields:

```sql
creatives (
  id uuid PRIMARY KEY,
  campaign_id uuid REFERENCES campaigns(id),
  layout_type text,                    -- e.g., 'monthly_reset_take_what_you_need'
  aspect_ratio text,                   -- '1080x1350'
  background_image_url text,           -- Main image URL
  header_text text,                    -- Headline
  description_text text,               -- Body text
  cta_text text,                       -- CTA button text
  content_text text,                   -- Additional content (captions, etc.)
  show_header boolean,                 -- Toggle headline
  show_description boolean,            -- Toggle description
  show_cta boolean,                    -- Toggle CTA
  show_logo boolean,                   -- Toggle logo
  brand_logo_url text,                 -- Brand logo URL
  header_color text,                   -- Brand secondary color
  description_color text,              -- Text color
  cta_text_color text,                 -- CTA text color
  cta_bg_color text,                   -- Brand primary color
  header_font_size numeric,            -- Font size override
  description_font_size numeric,       -- Font size override
  cta_font_size numeric,               -- Font size override
  font_family text,                    -- Typography override
  created_at timestamptz,
  updated_at timestamptz
)
```

## 🎓 Advanced Customization

### Adding New Templates
1. Add template definition to `src/config/creativeTemplates.ts`
2. Add creative to campaign preset in `src/config/campaignPresets.ts`
3. Add to backend preset in `supabase/functions/generate-campaign/index.ts`
4. Test with a new campaign

### Custom Color Mappings
In template layer definition:
```typescript
{
  backgroundColorBind: 'creative.cta_bg_color',  // Dynamic brand color
  backgroundColor: '#EA2B45',                    // Fallback
}
```

### Adding Image Slots
Templates support multiple image types:
- `background_image_url` - Main hero image
- `secondary_image_url` - Second image (requires backend update)
- `staticImageUrl` - Static decorative images (icons, etc.)

## 📖 Full Documentation

For detailed implementation details, see:
- [`MONTHLY_RESET_CAMPAIGN.md`](./MONTHLY_RESET_CAMPAIGN.md) - Complete technical documentation

## ✨ What's Next

### Recommended Enhancements
1. **AI Image Generation** - Generate images with Flux/DALL-E for each template
2. **Secondary Image Support** - Enable Image B upload for "Pick Your Vibe"
3. **Animations** - Add micro-animations (clock hands, coffee steam)
4. **Font Picker** - Allow custom font selection per campaign
5. **Batch Export** - Export all creatives as a ZIP file
6. **A/B Testing** - Track performance of different variations

## 🆘 Support

If you encounter issues:
1. Check browser console for errors
2. Review `MONTHLY_RESET_CAMPAIGN.md` for troubleshooting
3. Verify database schema is up to date
4. Check Supabase logs for backend errors

## 🎉 Success!

You now have a fully functional Monthly Reset campaign system with:
- ✅ 5 customizable templates
- ✅ Automatic brand color application
- ✅ Real-time preview and editing
- ✅ Image upload support
- ✅ Database persistence
- ✅ Export/download functionality
- ✅ Campaign scheduling

Happy creating! 🚀



