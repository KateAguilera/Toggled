-- Apply new campaign and creative columns
-- Run this once to update the schema

-- Add campaign type and preset tracking columns to campaigns table
ALTER TABLE public.campaigns 
  ADD COLUMN IF NOT EXISTS campaign_type text DEFAULT 'preset',
  ADD COLUMN IF NOT EXISTS preset_id text;

-- Add indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_campaigns_type ON public.campaigns(campaign_type);
CREATE INDEX IF NOT EXISTS idx_campaigns_preset ON public.campaigns(preset_id);

-- Add logo visibility control to creatives table
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS show_logo boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS brand_logo_url text;

-- Add layer_overrides column for drag-and-drop positioning
-- Stores position overrides as JSONB: { "layerId": { "x": 100, "y": 200 }, ... }
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS layer_overrides JSONB DEFAULT '{}';

-- Add layer_style_overrides column for style overrides (colors, fonts, etc.)
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS layer_style_overrides JSONB DEFAULT '{}';

-- Confirmation
SELECT 'Migrations applied successfully!' as status;

