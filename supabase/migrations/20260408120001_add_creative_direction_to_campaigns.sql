-- Copy of definition brief at campaign creation for editor regen and API consumers.
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS creative_direction text;

COMMENT ON COLUMN public.campaigns.creative_direction IS
  'Snapshot from campaign_definitions at creation; used when regenerating AI HTML in the editor.';
