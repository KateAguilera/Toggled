-- Create visual_templates table
CREATE TABLE public.visual_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  layout JSONB NOT NULL,
  preview_image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.visual_templates ENABLE ROW LEVEL SECURITY;

-- Create policy to allow everyone to read templates
CREATE POLICY "Everyone can view visual templates" 
ON public.visual_templates 
FOR SELECT 
USING (true);

-- Create policy to allow admins to insert templates
CREATE POLICY "Admins can insert visual templates" 
ON public.visual_templates 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create policy to allow admins to update templates
CREATE POLICY "Admins can update visual templates" 
ON public.visual_templates 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create policy to allow admins to delete templates
CREATE POLICY "Admins can delete visual templates" 
ON public.visual_templates 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert 5 starter visual templates
INSERT INTO public.visual_templates (name, category, layout) VALUES
(
  'Minimal Promo',
  'Sale / Promo',
  '{
    "canvasWidth": 1080,
    "canvasHeight": 1080,
    "backgroundStyle": "gradient",
    "backgroundColor": "#667eea",
    "gradientColors": ["#667eea", "#764ba2"],
    "logo": {
      "x": 50,
      "y": 50,
      "width": 120,
      "height": 120,
      "placeholder": "Logo"
    },
    "mainImage": {
      "x": 0,
      "y": 0,
      "width": 1080,
      "height": 1080,
      "opacity": 0.3,
      "placeholder": "Background Image"
    },
    "headline": {
      "x": 60,
      "y": 800,
      "width": 960,
      "height": 120,
      "fontSize": 56,
      "fontWeight": "bold",
      "color": "#ffffff",
      "align": "left",
      "placeholder": "Your Headline Here"
    },
    "body": {
      "x": 60,
      "y": 920,
      "width": 960,
      "height": 80,
      "fontSize": 24,
      "color": "#ffffff",
      "align": "left",
      "placeholder": "Supporting text or call to action"
    }
  }'::jsonb
),
(
  'Split Layout',
  'Brand Story',
  '{
    "canvasWidth": 1080,
    "canvasHeight": 1080,
    "backgroundStyle": "solid",
    "backgroundColor": "#ffffff",
    "logo": {
      "x": 600,
      "y": 50,
      "width": 100,
      "height": 100,
      "placeholder": "Logo"
    },
    "mainImage": {
      "x": 0,
      "y": 0,
      "width": 540,
      "height": 1080,
      "placeholder": "Main Image"
    },
    "headline": {
      "x": 580,
      "y": 200,
      "width": 440,
      "height": 200,
      "fontSize": 48,
      "fontWeight": "bold",
      "color": "#1a1a1a",
      "align": "left",
      "placeholder": "Tell Your Story"
    },
    "body": {
      "x": 580,
      "y": 440,
      "width": 440,
      "height": 400,
      "fontSize": 20,
      "lineHeight": 1.6,
      "color": "#4a5568",
      "align": "left",
      "placeholder": "Share the details of your brand, product, or message here. This layout gives equal weight to visuals and text."
    },
    "cta": {
      "x": 580,
      "y": 900,
      "width": 200,
      "height": 60,
      "fontSize": 18,
      "backgroundColor": "#667eea",
      "color": "#ffffff",
      "align": "center",
      "placeholder": "Learn More"
    }
  }'::jsonb
),
(
  'Square Card',
  'Social Post',
  '{
    "canvasWidth": 1080,
    "canvasHeight": 1080,
    "backgroundStyle": "solid",
    "backgroundColor": "#f7fafc",
    "logo": {
      "x": 440,
      "y": 80,
      "width": 200,
      "height": 200,
      "placeholder": "Logo"
    },
    "mainImage": {
      "x": 140,
      "y": 320,
      "width": 800,
      "height": 450,
      "borderRadius": 16,
      "placeholder": "Main Image"
    },
    "headline": {
      "x": 140,
      "y": 810,
      "width": 800,
      "height": 100,
      "fontSize": 42,
      "fontWeight": "bold",
      "color": "#1a1a1a",
      "align": "center",
      "placeholder": "Clean & Simple"
    },
    "body": {
      "x": 140,
      "y": 920,
      "width": 800,
      "height": 80,
      "fontSize": 18,
      "color": "#718096",
      "align": "center",
      "placeholder": "Perfect for showcasing products or announcements"
    }
  }'::jsonb
),
(
  'Bold Header Bar',
  'Tips & Advice',
  '{
    "canvasWidth": 1080,
    "canvasHeight": 1080,
    "backgroundStyle": "solid",
    "backgroundColor": "#ffffff",
    "headerBar": {
      "x": 0,
      "y": 0,
      "width": 1080,
      "height": 180,
      "backgroundColor": "#2d3748"
    },
    "logo": {
      "x": 60,
      "y": 40,
      "width": 100,
      "height": 100,
      "placeholder": "Logo"
    },
    "mainImage": {
      "x": 90,
      "y": 240,
      "width": 900,
      "height": 500,
      "borderRadius": 12,
      "placeholder": "Main Image"
    },
    "headline": {
      "x": 90,
      "y": 780,
      "width": 900,
      "height": 120,
      "fontSize": 48,
      "fontWeight": "bold",
      "color": "#1a1a1a",
      "align": "left",
      "placeholder": "Expert Tips"
    },
    "body": {
      "x": 90,
      "y": 910,
      "width": 900,
      "height": 120,
      "fontSize": 20,
      "color": "#4a5568",
      "align": "left",
      "placeholder": "Share valuable insights and actionable advice with your audience"
    }
  }'::jsonb
),
(
  'Moodboard',
  'Moodboard / Visual',
  '{
    "canvasWidth": 1080,
    "canvasHeight": 1080,
    "backgroundStyle": "solid",
    "backgroundColor": "#faf5ff",
    "logo": {
      "x": 50,
      "y": 50,
      "width": 80,
      "height": 80,
      "placeholder": "Logo"
    },
    "mainImage": {
      "x": 60,
      "y": 200,
      "width": 440,
      "height": 600,
      "placeholder": "Image 1"
    },
    "secondaryImage": {
      "x": 540,
      "y": 200,
      "width": 480,
      "height": 290,
      "placeholder": "Image 2"
    },
    "tertiaryImage": {
      "x": 540,
      "y": 510,
      "width": 480,
      "height": 290,
      "placeholder": "Image 3"
    },
    "textOverlay": {
      "x": 60,
      "y": 850,
      "width": 960,
      "height": 180,
      "fontSize": 36,
      "fontWeight": "bold",
      "color": "#553c9a",
      "align": "left",
      "backgroundColor": "rgba(255, 255, 255, 0.9)",
      "padding": 30,
      "placeholder": "Curated Collection"
    }
  }'::jsonb
);