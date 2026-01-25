-- Add separate text colors for AirDrop action labels (Ignore/Accept)
-- Keep null by default so the template’s original fill color remains unchanged.

alter table public.creatives
  add column if not exists airdrop_ignore_color text,
  add column if not exists airdrop_accept_color text;


