CREATE TABLE IF NOT EXISTS public.brand_dna (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    brand_name TEXT,
    logo_url TEXT,
    brand_images TEXT[] DEFAULT '{}',
    colour_palette TEXT[] DEFAULT '{}',
    tone_of_voice TEXT,
    brand_values TEXT[] DEFAULT '{}',
    audience_description TEXT,
    brand_summary TEXT,
    example_copy TEXT[] DEFAULT '{}',
    example_images TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT brand_dna_workspace_id_key UNIQUE (workspace_id)
);

ALTER TABLE public.brand_dna ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand dna for their workspaces"
    ON public.brand_dna FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_dna.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert brand dna for their workspaces"
    ON public.brand_dna FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_dna.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update brand dna for their workspaces"
    ON public.brand_dna FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_dna.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete brand dna for their workspaces"
    ON public.brand_dna FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_dna.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

