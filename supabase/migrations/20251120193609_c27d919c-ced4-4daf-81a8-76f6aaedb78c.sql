-- Create storage bucket for brand assets
INSERT INTO storage.buckets (id, name, public) 
VALUES ('brand-assets', 'brand-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Create policies for brand assets bucket
CREATE POLICY "Anyone can view brand assets"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'brand-assets');

CREATE POLICY "Authenticated users can upload brand assets"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'brand-assets' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own brand assets"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'brand-assets' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their own brand assets"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'brand-assets' AND auth.uid() IS NOT NULL);