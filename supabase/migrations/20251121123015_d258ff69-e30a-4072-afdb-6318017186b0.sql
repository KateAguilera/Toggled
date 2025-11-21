-- Create workspaces table
CREATE TABLE public.workspaces (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create brand_assets table
CREATE TABLE public.brand_assets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  logo_url TEXT,
  images TEXT[], -- Array of image URLs
  fonts TEXT[], -- Array of font names
  colours TEXT[], -- Array of color hex codes
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create brand_voice table
CREATE TABLE public.brand_voice (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  tone TEXT,
  keywords TEXT[], -- Array of keywords
  bio TEXT,
  audience TEXT,
  competitors TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_voice ENABLE ROW LEVEL SECURITY;

-- Workspace policies
CREATE POLICY "Users can view their own workspaces"
  ON public.workspaces FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workspaces"
  ON public.workspaces FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own workspaces"
  ON public.workspaces FOR DELETE
  USING (auth.uid() = user_id);

-- Brand assets policies
CREATE POLICY "Users can view their workspace brand assets"
  ON public.brand_assets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert brand assets for their workspaces"
  ON public.brand_assets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their workspace brand assets"
  ON public.brand_assets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their workspace brand assets"
  ON public.brand_assets FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

-- Brand voice policies
CREATE POLICY "Users can view their workspace brand voice"
  ON public.brand_voice FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert brand voice for their workspaces"
  ON public.brand_voice FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their workspace brand voice"
  ON public.brand_voice FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their workspace brand voice"
  ON public.brand_voice FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.user_id = auth.uid()
    )
  );

-- Add triggers for updated_at
CREATE TRIGGER update_brand_assets_updated_at
  BEFORE UPDATE ON public.brand_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_brand_voice_updated_at
  BEFORE UPDATE ON public.brand_voice
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Migrate existing brands data to workspaces
INSERT INTO public.workspaces (user_id, name, created_at)
SELECT user_id, brand_name, created_at
FROM public.brands;

-- Migrate brand data to brand_assets
INSERT INTO public.brand_assets (workspace_id, logo_url, images, colours)
SELECT 
  w.id,
  b.logo_url,
  CASE 
    WHEN b.brand_images IS NOT NULL THEN string_to_array(b.brand_images, ',')
    ELSE ARRAY[]::TEXT[]
  END,
  CASE 
    WHEN b.colours IS NOT NULL THEN string_to_array(b.colours, ',')
    ELSE ARRAY[]::TEXT[]
  END
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name;

-- Migrate brand voice data
INSERT INTO public.brand_voice (workspace_id, tone, bio)
SELECT 
  w.id,
  b.tone_of_voice,
  b.brand_story
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name;

-- Add workspace_id to existing tables that reference brand_id
ALTER TABLE public.content_requests ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;
ALTER TABLE public.generated_content ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;
ALTER TABLE public.scheduled_posts ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;
ALTER TABLE public.video_content ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;

-- Populate workspace_id in existing tables
UPDATE public.content_requests cr
SET workspace_id = w.id
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name
WHERE cr.brand_id = b.id;

UPDATE public.generated_content gc
SET workspace_id = w.id
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name
WHERE gc.brand_id = b.id;

UPDATE public.scheduled_posts sp
SET workspace_id = w.id
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name
WHERE sp.brand_id = b.id;

UPDATE public.video_content vc
SET workspace_id = w.id
FROM public.brands b
JOIN public.workspaces w ON w.user_id = b.user_id AND w.name = b.brand_name
WHERE vc.brand_id = b.id;