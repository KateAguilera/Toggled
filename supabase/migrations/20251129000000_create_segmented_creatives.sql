-- Create segmented_creatives table for AI-segmented layered images
CREATE TABLE IF NOT EXISTS public.segmented_creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  
  -- Source
  original_image_url text NOT NULL,
  original_prompt text,
  
  -- Segmented layers (array of objects with {id, type, url, bbox, zIndex})
  layers jsonb NOT NULL DEFAULT '[]',
  
  -- Text overlays
  text_elements jsonb DEFAULT '[]',
  
  -- Canvas settings
  canvas_width integer DEFAULT 1080,
  canvas_height integer DEFAULT 1080,
  
  -- Status
  segmentation_status text DEFAULT 'pending', -- pending, processing, completed, failed
  segmentation_error text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_segmented_creatives_workspace ON public.segmented_creatives(workspace_id);
CREATE INDEX idx_segmented_creatives_status ON public.segmented_creatives(segmentation_status);

-- Enable RLS
ALTER TABLE public.segmented_creatives ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their workspace creatives"
  ON public.segmented_creatives FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert to their workspaces"
  ON public.segmented_creatives FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their workspace creatives"
  ON public.segmented_creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their workspace creatives"
  ON public.segmented_creatives FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );




