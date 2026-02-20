-- Add content_examples column to brand_settings if it doesn't exist
-- This column stores example content/posts that the AI uses to match the brand's writing style

ALTER TABLE public.brand_settings 
ADD COLUMN IF NOT EXISTS content_examples TEXT[] DEFAULT '{}';

COMMENT ON COLUMN public.brand_settings.content_examples IS 'Example content posts that AI uses to match brand writing style';

-- Notify PostgREST to reload the schema cache
NOTIFY pgrst, 'reload schema';




