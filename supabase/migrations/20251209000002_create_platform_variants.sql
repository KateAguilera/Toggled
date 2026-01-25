-- Create table to store platform-specific resized creative variants
CREATE TABLE IF NOT EXISTS public.creative_platform_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creative_id UUID NOT NULL REFERENCES public.creatives(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook', 'linkedin')),
  variant_type TEXT NOT NULL CHECK (variant_type IN ('square', 'portrait', 'story', 'link', 'standard')),
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(creative_id, platform, variant_type)
);

-- Enable RLS
ALTER TABLE public.creative_platform_variants ENABLE ROW LEVEL SECURITY;

-- Create policies for creative_platform_variants
-- Users can view variants for creatives in their workspace
CREATE POLICY "Users can view their workspace creative variants"
  ON public.creative_platform_variants
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  );

-- Users can insert variants for their workspace creatives
CREATE POLICY "Users can insert their workspace creative variants"
  ON public.creative_platform_variants
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  );

-- Users can update variants for their workspace creatives
CREATE POLICY "Users can update their workspace creative variants"
  ON public.creative_platform_variants
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  );

-- Users can delete variants for their workspace creatives
CREATE POLICY "Users can delete their workspace creative variants"
  ON public.creative_platform_variants
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  );

-- Create trigger for updated_at
CREATE TRIGGER update_creative_platform_variants_updated_at
  BEFORE UPDATE ON public.creative_platform_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_creative_platform_variants_creative_id ON public.creative_platform_variants(creative_id);
CREATE INDEX IF NOT EXISTS idx_creative_platform_variants_platform ON public.creative_platform_variants(platform);

-- Add comments for documentation
COMMENT ON TABLE public.creative_platform_variants IS 'Stores platform-specific resized versions of creatives';
COMMENT ON COLUMN public.creative_platform_variants.platform IS 'Social media platform (instagram, facebook, linkedin)';
COMMENT ON COLUMN public.creative_platform_variants.variant_type IS 'Size variant (square, portrait, story, link, standard)';
COMMENT ON COLUMN public.creative_platform_variants.image_url IS 'Supabase storage URL for the resized image';



