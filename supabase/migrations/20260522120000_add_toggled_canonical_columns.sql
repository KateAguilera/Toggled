-- Canonical Toggled layout state (React SSR source of truth). ai_html remains a derived cache.
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS toggled_layout_id text,
  ADD COLUMN IF NOT EXISTS toggled_theme_id text,
  ADD COLUMN IF NOT EXISTS toggled_fields jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.creatives.toggled_layout_id IS 'Toggled template layout id: hero|split|type|grid|promo|quote';
COMMENT ON COLUMN public.creatives.toggled_theme_id IS 'Toggled theme id: studio-minimal|downtown-muse|night-luxe';
COMMENT ON COLUMN public.creatives.toggled_fields IS 'Canonical copy + image URLs + visibility flags for Toggled React SSR';

-- Backfill ids from existing toggled:layout:theme layout_type slugs
UPDATE public.creatives c
SET
  toggled_layout_id = lower((regexp_match(c.layout_type, '^toggled:([^:]+):', 'i'))[1]),
  toggled_theme_id = lower((regexp_match(c.layout_type, '^toggled:[^:]+:([^:]+)$', 'i'))[1])
WHERE c.layout_type ~* '^toggled:'
  AND (c.toggled_layout_id IS NULL OR c.toggled_theme_id IS NULL);
