-- Create brand_settings table
CREATE TABLE IF NOT EXISTS public.brand_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    brand_name TEXT NOT NULL,
    logo_url TEXT,
    colors TEXT[] DEFAULT '{}',
    fonts TEXT[] DEFAULT '{}',
    image_style TEXT,
    tone TEXT,
    audience TEXT,
    keywords TEXT[] DEFAULT '{}',
    content_examples TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT brand_settings_workspace_id_key UNIQUE (workspace_id)
);

-- Add RLS policies for brand_settings
ALTER TABLE public.brand_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand settings for their workspaces"
    ON public.brand_settings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert brand settings for their workspaces"
    ON public.brand_settings FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update brand settings for their workspaces"
    ON public.brand_settings FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete brand settings for their workspaces"
    ON public.brand_settings FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.workspaces
            WHERE workspaces.id = brand_settings.workspace_id
            AND workspaces.user_id = auth.uid()
        )
    );

-- Update generated_content table
ALTER TABLE public.generated_content 
ADD COLUMN IF NOT EXISTS content_type TEXT DEFAULT 'social_post',
ADD COLUMN IF NOT EXISTS content_text TEXT, -- Generic text field for non-social content
ADD COLUMN IF NOT EXISTS meta_data JSONB DEFAULT '{}'::jsonb; -- For any extra data

-- Make brand_id nullable since we are moving to workspace-based brand settings
ALTER TABLE public.generated_content ALTER COLUMN brand_id DROP NOT NULL;

-- Ensure workspace_id is indexed for performance
CREATE INDEX IF NOT EXISTS idx_generated_content_workspace_id ON public.generated_content(workspace_id);
