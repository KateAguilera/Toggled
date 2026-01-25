-- Add industry and templates_version fields to campaigns table for v2 support

-- Add industry field to campaigns
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS industry text DEFAULT 'general';

COMMENT ON COLUMN public.campaigns.industry IS 'Industry/vertical for this campaign (e.g., hair_salon, spa, nail_tech). Used to apply industry-specific defaults for v2 campaigns.';

-- Add templates_version field to campaigns
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS templates_version text DEFAULT 'v1' CHECK (templates_version IN ('v1', 'v2'));

COMMENT ON COLUMN public.campaigns.templates_version IS 'Template system version: v1 (legacy) or v2 (new layer-based system with industry awareness and brand colors)';

-- Create index on templates_version for filtering queries
CREATE INDEX IF NOT EXISTS idx_campaigns_templates_version ON public.campaigns (templates_version);

-- Create index on industry for filtering queries
CREATE INDEX IF NOT EXISTS idx_campaigns_industry ON public.campaigns (industry);


