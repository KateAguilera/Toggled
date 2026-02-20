INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'creative-assets',
  'creative-assets',
  true,
  52428800,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can upload creative assets" ON storage.objects;
CREATE POLICY "Authenticated users can upload creative assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'creative-assets');

DROP POLICY IF EXISTS "Authenticated users can update creative assets" ON storage.objects;
CREATE POLICY "Authenticated users can update creative assets"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'creative-assets');

DROP POLICY IF EXISTS "Authenticated users can delete creative assets" ON storage.objects;
CREATE POLICY "Authenticated users can delete creative assets"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'creative-assets');

DROP POLICY IF EXISTS "Public can read creative assets" ON storage.objects;
CREATE POLICY "Public can read creative assets"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'creative-assets');

DROP POLICY IF EXISTS "Service role has full access to creative assets" ON storage.objects;
CREATE POLICY "Service role has full access to creative assets"
ON storage.objects FOR ALL TO service_role
USING (bucket_id = 'creative-assets')
WITH CHECK (bucket_id = 'creative-assets');
