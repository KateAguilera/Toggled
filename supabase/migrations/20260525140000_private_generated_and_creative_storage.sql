-- Make generated-content and creative-assets buckets private; scope authenticated reads to owner folder.

UPDATE storage.buckets
SET public = false
WHERE id IN ('generated-content', 'creative-assets');

-- Remove public read policies
DROP POLICY IF EXISTS "Public read access for generated content" ON storage.objects;
DROP POLICY IF EXISTS "Public can read creative assets" ON storage.objects;

-- Authenticated users may read objects in their own uid-prefixed folder
DROP POLICY IF EXISTS "Users can read own generated content files" ON storage.objects;
CREATE POLICY "Users can read own generated content files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'generated-content'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can read own creative asset files" ON storage.objects;
CREATE POLICY "Users can read own creative asset files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'creative-assets'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
