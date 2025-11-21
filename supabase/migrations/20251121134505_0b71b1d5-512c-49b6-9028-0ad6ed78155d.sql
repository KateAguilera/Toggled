-- Create templates table
CREATE TABLE public.templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  preview_image_url TEXT,
  content_type TEXT NOT NULL CHECK (content_type IN ('static', 'carousel', 'video')),
  ai_prompt TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

-- Create policy to allow everyone to read templates
CREATE POLICY "Everyone can view templates" 
ON public.templates 
FOR SELECT 
USING (true);

-- Create policy to allow admins to insert templates
CREATE POLICY "Admins can insert templates" 
ON public.templates 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create policy to allow admins to update templates
CREATE POLICY "Admins can update templates" 
ON public.templates 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create policy to allow admins to delete templates
CREATE POLICY "Admins can delete templates" 
ON public.templates 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert 8 starter templates
INSERT INTO public.templates (name, description, category, content_type, ai_prompt, preview_image_url) VALUES
(
  'Quick Promo',
  'A short punchy promo caption for offers or announcements.',
  'Sale / Promo',
  'static',
  'Write a short, energetic promotional caption under 25 words using the brand''s tone and audience.',
  NULL
),
(
  'Teach Something',
  'Quick and easy educational mini-post.',
  'Educational',
  'static',
  'Create a helpful micro-lesson in one sentence relevant to the brand''s niche.',
  NULL
),
(
  'Brand Story Carousel',
  'Multi-slide carousel introducing the brand.',
  'Brand Story',
  'carousel',
  'Generate 4–6 carousel slides introducing the brand''s mission, values, and unique angle.',
  NULL
),
(
  '3 Quick Tips',
  'Three helpful tips formatted as bullets.',
  'Tips & Advice',
  'static',
  'Write 3 concise tips relevant to the industry in the brand''s tone of voice.',
  NULL
),
(
  'Behind the Scenes',
  'Peel-back-the-curtain style caption.',
  'Behind the Scenes',
  'static',
  'Create a behind-the-scenes style caption that humanises the brand.',
  NULL
),
(
  'Moodboard Visual Cue',
  'Template designed to generate moodboard-style visuals.',
  'Moodboard / Visual',
  'static',
  'Generate a stylish AI visual description for a branded moodboard image.',
  NULL
),
(
  'Expert Insight',
  'Opinion-led insight piece.',
  'Educational',
  'static',
  'Write a thought-leadership opinion introducing a pain point and giving insight.',
  NULL
),
(
  '30-second Script',
  'Short script for a social video.',
  'Social Post',
  'video',
  'Write a 30-second social video script with hook, body, and CTA.',
  NULL
);