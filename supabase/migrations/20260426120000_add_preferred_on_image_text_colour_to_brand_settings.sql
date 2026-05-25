-- Default on-image text colour for creatives (Brand DNA / brand kit).
-- Nullable: when null, app falls back to secondary colour / template defaults.
ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS preferred_on_image_text_colour text NULL;

COMMENT ON COLUMN public.brand_settings.preferred_on_image_text_colour IS
  'Preferred colour for on-image headline/body text; CTA label still contrast-adjusted against CTA fill.';
