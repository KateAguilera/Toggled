-- Remove quote_card_test campaign definition
-- quote_card is layout-only, not a campaign
DELETE FROM public.campaign_definitions
WHERE id = 'quote_card_test';
