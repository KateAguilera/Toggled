-- Update spring_refresh: change third creative's layout_type from generic_single_image to editorial_single_image
UPDATE public.campaign_definitions
SET creatives = jsonb_set(
  creatives,
  '{2,layout_type}',
  '"editorial_single_image"'
)
WHERE id = 'spring_refresh';
