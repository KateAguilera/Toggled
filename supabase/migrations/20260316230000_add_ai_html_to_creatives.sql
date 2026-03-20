-- Add ai_html column to creatives table for raw HTML from generate-creative-ai
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS ai_html text;

COMMENT ON COLUMN public.creatives.ai_html IS 'Raw HTML from generate-creative-ai (Claude output). Rendered in iframe for preview.';
