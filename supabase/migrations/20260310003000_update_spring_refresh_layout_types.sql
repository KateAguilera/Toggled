-- Update spring_refresh creative layout types:
-- 1) awareness -> editorial_single_image
-- 2) urgency -> generic_side_by_side
-- 3) last_chance -> centered_single_image
UPDATE public.campaign_definitions
SET creatives =
  jsonb_set(
    jsonb_set(
      jsonb_set(creatives, '{0,layout_type}', '"editorial_single_image"'),
      '{1,layout_type}',
      '"generic_side_by_side"'
    ),
    '{2,layout_type}',
    '"centered_single_image"'
  )
WHERE id = 'spring_refresh';
