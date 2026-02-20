-- Add social_copy column to campaigns table
-- This stores an array of social copy variants as defined in src/types/campaign.ts

ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS social_copy jsonb DEFAULT '[]'::jsonb;

-- Add comment explaining the structure
COMMENT ON COLUMN public.campaigns.social_copy IS 'Array of SocialCopy objects: [{id, platform, variant, text}]';

-- Create GIN index for efficient JSON querying
CREATE INDEX IF NOT EXISTS idx_campaigns_social_copy ON public.campaigns USING GIN (social_copy);


