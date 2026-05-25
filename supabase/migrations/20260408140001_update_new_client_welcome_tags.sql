-- new_client_welcome: services creative (index 1) — broaden preferred_tags for two-up layout.

UPDATE public.campaign_definitions
SET creatives = jsonb_set(
  creatives,
  '{1,preferred_tags}',
  '["salon_interior", "nail_set", "nail_set_pastel"]'::jsonb
)
WHERE id = 'new_client_welcome';
