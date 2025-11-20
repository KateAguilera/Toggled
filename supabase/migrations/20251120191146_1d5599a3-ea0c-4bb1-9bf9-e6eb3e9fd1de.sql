-- First, drop the foreign key constraint from generated_content
ALTER TABLE public.generated_content
  DROP CONSTRAINT IF EXISTS generated_content_content_request_id_fkey;

-- Drop the content_request_id column from generated_content
ALTER TABLE public.generated_content
  DROP COLUMN IF EXISTS content_request_id;

-- Now we can safely drop the content_requests table
DROP TABLE IF EXISTS public.content_requests;

-- Modify brands table to match new schema
ALTER TABLE public.brands 
  DROP COLUMN IF EXISTS website_url,
  DROP COLUMN IF EXISTS brand_dna,
  DROP COLUMN IF EXISTS updated_at;

ALTER TABLE public.brands 
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS brand_images TEXT,
  ADD COLUMN IF NOT EXISTS brand_kit_json TEXT;

-- Rename brand_tone to tone_of_voice
ALTER TABLE public.brands 
  RENAME COLUMN brand_tone TO tone_of_voice;

-- Rename brand_colours to colours for consistency
ALTER TABLE public.brands 
  RENAME COLUMN brand_colours TO colours;

-- Remove the update trigger on brands since we removed updated_at
DROP TRIGGER IF EXISTS update_brands_updated_at ON public.brands;

-- Rename ideas table to post_ideas and add source field
ALTER TABLE public.ideas 
  RENAME TO post_ideas;

ALTER TABLE public.post_ideas
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user', 'AI'));

-- Create static_templates table first (needed for foreign key in generated_content)
CREATE TABLE IF NOT EXISTS public.static_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_name TEXT NOT NULL,
  template_image_preview_url TEXT,
  template_json TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.static_templates ENABLE ROW LEVEL SECURITY;

-- Templates are viewable by everyone
CREATE POLICY "Everyone can view templates"
  ON public.static_templates
  FOR SELECT
  USING (true);

-- Only admins can manage templates
CREATE POLICY "Admins can insert templates"
  ON public.static_templates
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update templates"
  ON public.static_templates
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete templates"
  ON public.static_templates
  FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Now modify generated_content table
ALTER TABLE public.generated_content
  ADD COLUMN IF NOT EXISTS headline TEXT,
  ADD COLUMN IF NOT EXISTS subheadline TEXT,
  ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.static_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS generated_image_url TEXT;

-- Create video_content table
CREATE TABLE IF NOT EXISTS public.video_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  ai_caption TEXT,
  ai_hashtags TEXT,
  ai_hook TEXT,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.video_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own video content"
  ON public.video_content
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own video content"
  ON public.video_content
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own video content"
  ON public.video_content
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own video content"
  ON public.video_content
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all video content"
  ON public.video_content
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create media_assets table
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('image', 'carousel', 'video', 'cover')),
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own media assets"
  ON public.media_assets
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own media assets"
  ON public.media_assets
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own media assets"
  ON public.media_assets
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all media assets"
  ON public.media_assets
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create scheduled_posts table
CREATE TABLE IF NOT EXISTS public.scheduled_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK (content_type IN ('generated', 'video')),
  generated_content_id UUID REFERENCES public.generated_content(id) ON DELETE CASCADE,
  video_content_id UUID REFERENCES public.video_content(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.scheduled_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own scheduled posts"
  ON public.scheduled_posts
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own scheduled posts"
  ON public.scheduled_posts
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scheduled posts"
  ON public.scheduled_posts
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scheduled posts"
  ON public.scheduled_posts
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all scheduled posts"
  ON public.scheduled_posts
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));