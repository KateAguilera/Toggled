-- Create storage bucket for generated images

-- Insert bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'generated-content',
  'generated-content',
  true,
  52428800, -- 50 MB per file limit
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Create storage policy for public access
CREATE POLICY IF NOT EXISTS "Public read access for generated content"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'generated-content');

-- Allow authenticated users to upload to their workspace folders
CREATE POLICY IF NOT EXISTS "Users can upload to their workspace folders"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
  );

-- Allow users to delete from their workspace folders
CREATE POLICY IF NOT EXISTS "Users can delete from their workspace folders"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
  );

