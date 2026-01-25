-- Add strip text fields for tear-off strips in templates
-- These allow each tear-off strip label to be customized

ALTER TABLE public.creatives
ADD COLUMN IF NOT EXISTS strip_1 TEXT,
ADD COLUMN IF NOT EXISTS strip_2 TEXT,
ADD COLUMN IF NOT EXISTS strip_3 TEXT,
ADD COLUMN IF NOT EXISTS strip_4 TEXT,
ADD COLUMN IF NOT EXISTS strip_5 TEXT,
ADD COLUMN IF NOT EXISTS strip_6 TEXT,
ADD COLUMN IF NOT EXISTS strip_7 TEXT,
ADD COLUMN IF NOT EXISTS strip_8 TEXT;

-- Add comment explaining the columns
COMMENT ON COLUMN public.creatives.strip_1 IS 'Customizable text for tear-off strip 1';
COMMENT ON COLUMN public.creatives.strip_2 IS 'Customizable text for tear-off strip 2';
COMMENT ON COLUMN public.creatives.strip_3 IS 'Customizable text for tear-off strip 3';
COMMENT ON COLUMN public.creatives.strip_4 IS 'Customizable text for tear-off strip 4';
COMMENT ON COLUMN public.creatives.strip_5 IS 'Customizable text for tear-off strip 5';
COMMENT ON COLUMN public.creatives.strip_6 IS 'Customizable text for tear-off strip 6';
COMMENT ON COLUMN public.creatives.strip_7 IS 'Customizable text for tear-off strip 7';
COMMENT ON COLUMN public.creatives.strip_8 IS 'Customizable text for tear-off strip 8';



