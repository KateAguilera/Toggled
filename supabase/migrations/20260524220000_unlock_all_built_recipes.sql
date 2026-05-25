-- Unlock all 14 fully built recipes by removing future date gates.
-- The six seasonal recipes (back_to_school, autumn_transition, halloween,
-- black_friday, christmas_glam, new_year_reset) were previously gated with
-- future active_window dates. Setting active_window = NULL makes them
-- always-active so users can create them immediately.

UPDATE public.campaign_definitions
SET active_window = NULL
WHERE id IN (
  'back_to_school',
  'autumn_transition',
  'halloween',
  'black_friday',
  'christmas_glam',
  'new_year_reset'
);
