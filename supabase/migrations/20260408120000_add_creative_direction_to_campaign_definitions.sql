-- Campaign-level compositional/mood brief for AI HTML creatives (subordinate to brand kit).
ALTER TABLE public.campaign_definitions
  ADD COLUMN IF NOT EXISTS creative_direction text;

COMMENT ON COLUMN public.campaign_definitions.creative_direction IS
  'Campaign-level compositional/mood brief for generate-creative-ai; subordinate to brand colours, fonts, and logo rules.';
