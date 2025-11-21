-- Add unique constraint to workspace_id in brand_assets table
ALTER TABLE brand_assets
ADD CONSTRAINT brand_assets_workspace_id_key UNIQUE (workspace_id);

-- Add unique constraint to workspace_id in brand_voice table
ALTER TABLE brand_voice
ADD CONSTRAINT brand_voice_workspace_id_key UNIQUE (workspace_id);