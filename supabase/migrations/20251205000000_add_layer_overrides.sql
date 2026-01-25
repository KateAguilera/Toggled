-- Add layer_overrides column to creatives table
-- Stores position overrides for draggable elements as JSONB
-- Format: { "layerId": { "x": 100, "y": 200 }, ... }

ALTER TABLE creatives 
ADD COLUMN IF NOT EXISTS layer_overrides JSONB DEFAULT '{}';

-- Add comment for documentation
COMMENT ON COLUMN creatives.layer_overrides IS 'JSON object storing position overrides for template layers. Keys are layer IDs, values are {x, y} coordinates.';



