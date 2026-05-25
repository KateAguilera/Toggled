-- Remove layout-only campaign definitions (these are templates, not campaigns)
DELETE FROM public.campaign_definitions
WHERE id IN ('full_bleed', 'split_panel', 'image_grid');
