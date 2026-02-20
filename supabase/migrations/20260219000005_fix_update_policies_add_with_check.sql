-- FIX C2-1: Add WITH CHECK to UPDATE policies on all workspace-linked tables
-- Without WITH CHECK, users can UPDATE a row's workspace_id/campaign_id to point
-- to another user's workspace, effectively injecting data into the victim's view.
--
-- The USING clause controls which rows can be selected for updating.
-- The WITH CHECK clause controls what values are allowed AFTER the update.
-- Both must verify workspace ownership.

-- ============================================================
-- brand_assets: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their workspace brand assets" ON public.brand_assets;
CREATE POLICY "Users can update their workspace brand assets"
  ON public.brand_assets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- brand_voice: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their workspace brand voice" ON public.brand_voice;
CREATE POLICY "Users can update their workspace brand voice"
  ON public.brand_voice FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- brand_settings: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update brand settings for their workspaces" ON public.brand_settings;
CREATE POLICY "Users can update brand settings for their workspaces"
  ON public.brand_settings FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_settings.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_settings.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- brand_dna: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update brand dna for their workspaces" ON public.brand_dna;
CREATE POLICY "Users can update brand dna for their workspaces"
  ON public.brand_dna FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- generated_content: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update content in their workspaces" ON public.generated_content;
CREATE POLICY "Users can update content in their workspaces"
  ON public.generated_content FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- generated_images: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Workspace owners can update generated images" ON public.generated_images;
CREATE POLICY "Workspace owners can update generated images"
  ON public.generated_images FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- generated_creatives: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their workspace creatives" ON public.generated_creatives;
CREATE POLICY "Users can update their workspace creatives"
  ON public.generated_creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- segmented_creatives: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their workspace creatives" ON public.segmented_creatives;
CREATE POLICY "Users can update their workspace creatives"
  ON public.segmented_creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = segmented_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- campaigns: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Workspace owners can update campaigns" ON public.campaigns;
CREATE POLICY "Workspace owners can update campaigns"
  ON public.campaigns FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = campaigns.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = campaigns.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- creatives: UPDATE needs WITH CHECK (3-step chain)
-- ============================================================
DROP POLICY IF EXISTS "Workspace owners can update creatives" ON public.creatives;
CREATE POLICY "Workspace owners can update creatives"
  ON public.creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaigns
      JOIN public.workspaces ON workspaces.id = campaigns.workspace_id
      WHERE campaigns.id = creatives.campaign_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- creative_platform_variants: UPDATE needs WITH CHECK (4-step chain)
-- ============================================================
DROP POLICY IF EXISTS "Users can update their workspace creative variants" ON public.creative_platform_variants;
CREATE POLICY "Users can update their workspace creative variants"
  ON public.creative_platform_variants FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.creatives c
      JOIN public.campaigns camp ON c.campaign_id = camp.id
      JOIN public.workspaces w ON camp.workspace_id = w.id
      WHERE c.id = creative_platform_variants.creative_id
      AND w.owner_id = auth.uid()
    )
  );
