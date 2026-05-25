-- FIX: Missing FK constraints, updated_at triggers, and indexes

-- ============================================================
-- 1. Add FK on user_integrations.user_id
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'user_integrations'
      AND constraint_type = 'FOREIGN KEY'
      AND constraint_name = 'user_integrations_user_id_fkey'
  ) THEN
    ALTER TABLE public.user_integrations
      ADD CONSTRAINT user_integrations_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
-- ============================================================
-- 2. Add missing updated_at triggers
-- Using the existing update_updated_at_column() function
-- ============================================================

-- brand_dna
DROP TRIGGER IF EXISTS update_brand_dna_updated_at ON public.brand_dna;
CREATE TRIGGER update_brand_dna_updated_at
  BEFORE UPDATE ON public.brand_dna
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
-- generated_creatives
DROP TRIGGER IF EXISTS update_generated_creatives_updated_at ON public.generated_creatives;
CREATE TRIGGER update_generated_creatives_updated_at
  BEFORE UPDATE ON public.generated_creatives
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
-- segmented_creatives
DROP TRIGGER IF EXISTS update_segmented_creatives_updated_at ON public.segmented_creatives;
CREATE TRIGGER update_segmented_creatives_updated_at
  BEFORE UPDATE ON public.segmented_creatives
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
-- campaigns
DROP TRIGGER IF EXISTS update_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
-- creatives
DROP TRIGGER IF EXISTS update_creatives_updated_at ON public.creatives;
CREATE TRIGGER update_creatives_updated_at
  BEFORE UPDATE ON public.creatives
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
-- ============================================================
-- 3. Add missing indexes on FK columns used in queries
-- ============================================================

-- workspace_id on video_content (used in queries, no index)
CREATE INDEX IF NOT EXISTS idx_video_content_workspace_id ON public.video_content(workspace_id);
-- workspace_id on scheduled_posts (used in queries, no index)
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_workspace_id ON public.scheduled_posts(workspace_id);
-- workspace_id on content_requests (already has idx_content_requests_user_brand but not just workspace)
CREATE INDEX IF NOT EXISTS idx_content_requests_workspace_id ON public.content_requests(workspace_id);
-- brand_id on generated_content (FK column, no index)
CREATE INDEX IF NOT EXISTS idx_generated_content_brand_id ON public.generated_content(brand_id);
-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
