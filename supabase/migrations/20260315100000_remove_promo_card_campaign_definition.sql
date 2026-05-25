-- Remove promo_card campaign definition (layout template remains in creativeTemplates.ts)
DELETE FROM public.campaign_definitions
WHERE id = 'promo_card';
