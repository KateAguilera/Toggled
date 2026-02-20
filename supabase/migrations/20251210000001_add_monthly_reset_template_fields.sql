-- Add fields for Monthly Reset campaign templates (Templates 2-5)
-- These columns support the new editable text and image features

ALTER TABLE public.creatives
-- Template 2 (Running on Fumes) fields
ADD COLUMN IF NOT EXISTS intro_text TEXT,
ADD COLUMN IF NOT EXISTS cta_message TEXT,

-- Template 3 (Pick Your Vibe) fields
ADD COLUMN IF NOT EXISTS option_a_label TEXT,
ADD COLUMN IF NOT EXISTS option_b_label TEXT,
ADD COLUMN IF NOT EXISTS image_a_url TEXT,
ADD COLUMN IF NOT EXISTS image_b_url TEXT,

-- Template 4 (Polaroid/Client Love) fields
ADD COLUMN IF NOT EXISTS label_text TEXT,
ADD COLUMN IF NOT EXISTS cta_line_1 TEXT,
ADD COLUMN IF NOT EXISTS cta_line_2 TEXT,
ADD COLUMN IF NOT EXISTS cta_line_3 TEXT,
ADD COLUMN IF NOT EXISTS result_image_url TEXT;

-- Add comments explaining the columns
COMMENT ON COLUMN public.creatives.intro_text IS 'Intro text for templates (e.g., "You''ve been")';
COMMENT ON COLUMN public.creatives.cta_message IS 'CTA message text (e.g., "IT''S TIME FOR A RESET")';
COMMENT ON COLUMN public.creatives.option_a_label IS 'Label for option A in A/B templates';
COMMENT ON COLUMN public.creatives.option_b_label IS 'Label for option B in A/B templates';
COMMENT ON COLUMN public.creatives.image_a_url IS 'URL for option A image';
COMMENT ON COLUMN public.creatives.image_b_url IS 'URL for option B image';
COMMENT ON COLUMN public.creatives.label_text IS 'General label text (e.g., "CLIENT LOVE")';
COMMENT ON COLUMN public.creatives.cta_line_1 IS 'First line of multi-line CTA';
COMMENT ON COLUMN public.creatives.cta_line_2 IS 'Second line of multi-line CTA';
COMMENT ON COLUMN public.creatives.cta_line_3 IS 'Third line of multi-line CTA';
COMMENT ON COLUMN public.creatives.result_image_url IS 'URL for result/testimonial image';



