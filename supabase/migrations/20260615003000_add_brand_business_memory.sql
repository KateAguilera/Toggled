-- Lightweight business memory used by the Weekly Brief recommendation layer.
-- All fields are nullable so existing Brand DNA records remain valid.

ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS booking_link text,
  ADD COLUMN IF NOT EXISTS key_services text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS most_profitable_service text,
  ADD COLUMN IF NOT EXISTS quiet_periods text,
  ADD COLUMN IF NOT EXISTS booking_lead_time text,
  ADD COLUMN IF NOT EXISTS current_offer text,
  ADD COLUMN IF NOT EXISTS preferred_content_goal text;

COMMENT ON COLUMN public.brand_settings.booking_link IS
  'Primary client booking URL used in captions and campaign recommendations.';

COMMENT ON COLUMN public.brand_settings.key_services IS
  'Short list of services the business wants Toggled to remember for recommendations.';

COMMENT ON COLUMN public.brand_settings.most_profitable_service IS
  'Service Toggled should prioritise when recommending booking-focused campaigns.';

COMMENT ON COLUMN public.brand_settings.quiet_periods IS
  'Quiet days, months, or slot patterns the user wants help filling.';

COMMENT ON COLUMN public.brand_settings.booking_lead_time IS
  'Typical booking lead time, e.g. same week, 2 weeks, 1 month.';

COMMENT ON COLUMN public.brand_settings.current_offer IS
  'Current offer or priority promotion to weave into campaign planning.';

COMMENT ON COLUMN public.brand_settings.preferred_content_goal IS
  'Primary marketing goal, e.g. bookings, awareness, loyalty, premium positioning.';
