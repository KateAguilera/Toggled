-- Create creatives table for Pomelli-style creative management
CREATE TABLE IF NOT EXISTS public.creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE CASCADE NOT NULL,
  
  -- Layout
  layout_type text NOT NULL DEFAULT 'square',
  aspect_ratio text NOT NULL DEFAULT '1:1',
  
  -- Background
  background_image_url text,
  background_source text DEFAULT 'ai_generated',
  background_variants jsonb DEFAULT '[]'::jsonb,
  
  -- Text content
  header_text text,
  description_text text,
  cta_text text,
  
  -- Visibility toggles (persist to database)
  show_header boolean DEFAULT true,
  show_description boolean DEFAULT true,
  show_cta boolean DEFAULT true,
  
  -- Styling
  font_family text DEFAULT 'Inter',
  header_color text DEFAULT '#FFFFFF',
  header_font_size integer DEFAULT 48,
  description_color text DEFAULT '#FFFFFF',
  description_font_size integer DEFAULT 24,
  cta_text_color text DEFAULT '#FFFFFF',
  cta_bg_color text DEFAULT '#000000',
  cta_font_size integer DEFAULT 18,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create index for efficient campaign queries
CREATE INDEX idx_creatives_campaign ON public.creatives(campaign_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.creatives ENABLE ROW LEVEL SECURITY;

-- RLS policies: Workspace owners can manage creatives (inherited from campaigns)
CREATE POLICY "Workspace owners can view creatives"
  ON public.creatives FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can insert creatives"
  ON public.creatives FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can update creatives"
  ON public.creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can delete creatives"
  ON public.creatives FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  );




