-- Run this in Supabase Dashboard SQL Editor
-- This adds the strip_1 through strip_8 columns to the creatives table

ALTER TABLE public.creatives
ADD COLUMN IF NOT EXISTS strip_1 TEXT,
ADD COLUMN IF NOT EXISTS strip_2 TEXT,
ADD COLUMN IF NOT EXISTS strip_3 TEXT,
ADD COLUMN IF NOT EXISTS strip_4 TEXT,
ADD COLUMN IF NOT EXISTS strip_5 TEXT,
ADD COLUMN IF NOT EXISTS strip_6 TEXT,
ADD COLUMN IF NOT EXISTS strip_7 TEXT,
ADD COLUMN IF NOT EXISTS strip_8 TEXT;

-- Verify the columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'creatives' 
AND column_name LIKE 'strip_%'
ORDER BY column_name;



