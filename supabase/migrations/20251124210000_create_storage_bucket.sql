-- Create storage bucket for generated images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'generated-content',
  'generated-content',
  true,
  52428800,
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for generated content" ON storage.objects;
CREATE POLICY "Public read access for generated content"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'generated-content');

DROP POLICY IF EXISTS "Users can upload to their workspace folders" ON storage.objects;
CREATE POLICY "Users can upload to their workspace folders"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Users can delete from their workspace folders" ON storage.objects;
CREATE POLICY "Users can delete from their workspace folders"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
  );
