-- Drop the post_ideas table and all its dependencies
DROP TABLE IF EXISTS public.post_ideas CASCADE;

-- Create the new content_requests table
CREATE TABLE IF NOT EXISTS public.content_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  request_text TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('static', 'carousel', 'video')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.content_requests ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own content requests"
  ON public.content_requests
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own content requests"
  ON public.content_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own content requests"
  ON public.content_requests
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own content requests"
  ON public.content_requests
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all content requests"
  ON public.content_requests
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Update generated_content to reference content_requests instead of ideas
ALTER TABLE public.generated_content 
  DROP COLUMN IF EXISTS idea_id,
  ADD COLUMN IF NOT EXISTS content_request_id UUID REFERENCES public.content_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS recommended_template_id UUID REFERENCES public.static_templates(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_content_requests_user_brand 
  ON public.content_requests(user_id, brand_id);

CREATE INDEX IF NOT EXISTS idx_content_requests_created 
  ON public.content_requests(created_at DESC);