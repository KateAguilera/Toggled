-- Add campaign type and preset tracking columns to campaigns table
ALTER TABLE public.campaigns 
  ADD COLUMN IF NOT EXISTS campaign_type text DEFAULT 'preset' CHECK (campaign_type IN ('preset', 'free-form')),
  ADD COLUMN IF NOT EXISTS preset_id text;

-- Add indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_campaigns_type ON public.campaigns(campaign_type);
CREATE INDEX IF NOT EXISTS idx_campaigns_preset ON public.campaigns(preset_id);

-- Add comment for documentation
COMMENT ON COLUMN public.campaigns.campaign_type IS 'Type of campaign: preset (template-based) or free-form (AI-generated)';
COMMENT ON COLUMN public.campaigns.preset_id IS 'ID of preset template used (e.g., valentines-glow)';



