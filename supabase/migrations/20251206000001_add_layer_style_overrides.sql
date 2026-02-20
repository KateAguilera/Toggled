-- Add layer_style_overrides column to creatives to store style edits
-- JSONB format keyed by layer id, values are partial TemplateLayer style overrides

ALTER TABLE creatives
ADD COLUMN IF NOT EXISTS layer_style_overrides JSONB DEFAULT '{}';

COMMENT ON COLUMN creatives.layer_style_overrides IS 'JSON object storing style overrides per layer (colors, fonts, etc.)';



