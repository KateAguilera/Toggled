-- Store the offer details and extra context the user entered in the planning
-- modal so the campaign record is self-contained and can be re-generated later.
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS offer_details text,
  ADD COLUMN IF NOT EXISTS campaign_context text;
