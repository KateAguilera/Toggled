-- Remove image_grid campaign definition (three_image_grid is a layout only, not a campaign)
DELETE FROM public.campaign_definitions
WHERE id = 'image_grid';
