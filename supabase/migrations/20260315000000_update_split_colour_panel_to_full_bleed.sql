-- Migrate creatives with layout_type 'split_colour_panel' to 'full_bleed_image'
-- split_colour_panel template removed; full_bleed_image is the fallback

-- Update creatives table
UPDATE public.creatives
SET layout_type = 'full_bleed_image'
WHERE layout_type = 'split_colour_panel';

-- Update campaign_definitions creatives JSON (if any reference split_colour_panel)
UPDATE public.campaign_definitions
SET creatives = (
  SELECT jsonb_agg(
    CASE
      WHEN (elem->>'layout_type') = 'split_colour_panel'
      THEN jsonb_set(elem, '{layout_type}', '"full_bleed_image"')
      ELSE elem
    END
  )
  FROM jsonb_array_elements(creatives) AS elem
)
WHERE creatives::text LIKE '%split_colour_panel%';
