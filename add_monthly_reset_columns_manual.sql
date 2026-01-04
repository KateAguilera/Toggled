-- Run this in Supabase Dashboard SQL Editor
-- This adds the columns needed for Monthly Reset Templates 2-5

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

-- Verify the columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'creatives' 
AND column_name IN (
  'intro_text', 'cta_message', 'option_a_label', 'option_b_label',
  'image_a_url', 'image_b_url', 'label_text', 'cta_line_1',
  'cta_line_2', 'cta_line_3', 'result_image_url'
)
ORDER BY column_name;



