-- Add missing columns to campaigns table
-- This fixes the "Failed to create campaign" error

-- Add industry field
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS industry text DEFAULT 'general';

-- Add templates_version field
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS templates_version text DEFAULT 'v1' CHECK (templates_version IN ('v1', 'v2'));

-- Add social_copy field if missing
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS social_copy jsonb DEFAULT '[]'::jsonb;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_industry ON public.campaigns (industry);
CREATE INDEX IF NOT EXISTS idx_campaigns_templates_version ON public.campaigns (templates_version);
CREATE INDEX IF NOT EXISTS idx_campaigns_social_copy ON public.campaigns USING GIN (social_copy);

-- Verify the columns exist
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'campaigns'
AND table_schema = 'public'
AND column_name IN ('industry', 'templates_version', 'social_copy')
ORDER BY column_name;


