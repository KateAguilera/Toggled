-- Create brand_kit table (workspace-scoped)
CREATE TABLE IF NOT EXISTS public.brand_kit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    handle TEXT,
    location_enabled BOOLEAN DEFAULT false,
    location_text TEXT,
    booking_method TEXT,
    booking_url TEXT,
    services JSONB DEFAULT '[]'::jsonb,
    vibe TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT brand_kit_workspace_id_key UNIQUE (workspace_id)
);

-- Enable RLS
ALTER TABLE public.brand_kit ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view brand kit for their workspaces"
    ON public.brand_kit FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_kit.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert brand kit for their workspaces"
    ON public.brand_kit FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_kit.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can update brand kit for their workspaces"
    ON public.brand_kit FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_kit.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete brand kit for their workspaces"
    ON public.brand_kit FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_kit.workspace_id
            AND workspaces.owner_id = auth.uid()
        )
    );

-- Ensure update_updated_at_column exists (for projects without baseline migrations applied)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Keep updated_at in sync
CREATE TRIGGER update_brand_kit_updated_at
    BEFORE UPDATE ON public.brand_kit
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

