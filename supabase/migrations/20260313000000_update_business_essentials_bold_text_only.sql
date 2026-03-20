-- Update business_essentials: change third creative's layout_type from generic_stacked to bold_text_only
UPDATE public.campaign_definitions
SET
  creatives = jsonb_set(
    creatives,
    '{2,layout_type}',
    '"bold_text_only"'
  ),
  updated_at = now()
WHERE id = 'business_essentials';
