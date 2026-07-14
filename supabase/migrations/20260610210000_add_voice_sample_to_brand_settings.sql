-- Add voice_sample to brand_settings so users can capture their authentic writing
-- voice during onboarding. Used as a few-shot style guide in AI copy generation.
ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS voice_sample text;
