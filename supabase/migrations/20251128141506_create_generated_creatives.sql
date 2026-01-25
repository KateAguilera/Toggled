-- Create generated_creatives table for storing creative layouts and designs
CREATE TABLE IF NOT EXISTS public.generated_creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  
  -- Copy content
  headline text,
  subheadline text,
  body_copy text,
  cta_text text,
  
  -- Visual layout
  layout_json jsonb NOT NULL,
  background_image_url text,
  
  -- Metadata
  post_type text, -- 'sale', 'announcement', 'quote', 'default'
  aspect_ratio text DEFAULT '4:5', -- '1:1', '4:5', '16:9', '9:16'
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_generated_creatives_workspace ON public.generated_creatives(workspace_id);
CREATE INDEX idx_generated_creatives_created ON public.generated_creatives(created_at DESC);

-- Enable RLS
ALTER TABLE public.generated_creatives ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their workspace creatives"
  ON public.generated_creatives FOR SELECT
  USING (workspace_id IN (
    SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert their workspace creatives"
  ON public.generated_creatives FOR INSERT
  WITH CHECK (workspace_id IN (
    SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update their workspace creatives"
  ON public.generated_creatives FOR UPDATE
  USING (workspace_id IN (
    SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete their workspace creatives"
  ON public.generated_creatives FOR DELETE
  USING (workspace_id IN (
    SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
  ));




