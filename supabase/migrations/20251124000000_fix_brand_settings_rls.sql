-- Fix brand_settings RLS policies to use owner_id instead of user_id
-- The workspaces table uses owner_id, not user_id

DROP POLICY IF EXISTS "Users can view brand settings for their workspaces" ON public.brand_settings;
DROP POLICY IF EXISTS "Users can insert brand settings for their workspaces" ON public.brand_settings;
DROP POLICY IF EXISTS "Users can update brand settings for their workspaces" ON public.brand_settings;
DROP POLICY IF EXISTS "Users can delete brand settings for their workspaces" ON public.brand_settings;

CREATE POLICY "Users can view brand settings for their workspaces"
    ON public.brand_settings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert brand settings for their workspaces"
    ON public.brand_settings FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can update brand settings for their workspaces"
    ON public.brand_settings FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete brand settings for their workspaces"
    ON public.brand_settings FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

