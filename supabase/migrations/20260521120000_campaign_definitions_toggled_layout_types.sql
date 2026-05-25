-- Map preset campaign creative layout_type values (V1 template slugs) to Toggled
-- deterministic HTML slugs: `toggled:{layout}:{theme}`.
-- Image assignment continues to use `image_slots` (1 or 2) in generate-campaign; new
-- `toggled:*` branches apply when image_slots is absent.

UPDATE public.campaign_definitions AS cd
SET creatives = mapped.new_creatives
FROM (
  SELECT
    inner_cd.id,
    jsonb_agg(
      CASE (elem->>'layout_type')
        WHEN 'announcement' THEN elem || '{"layout_type":"toggled:hero:studio-minimal"}'::jsonb
        WHEN 'float' THEN elem || '{"layout_type":"toggled:hero:downtown-muse"}'::jsonb
        WHEN 'bottom-strip' THEN elem || '{"layout_type":"toggled:promo:studio-minimal"}'::jsonb
        WHEN 'duo' THEN elem || '{"layout_type":"toggled:split:downtown-muse"}'::jsonb
        ELSE elem
      END
      ORDER BY ord
    ) AS new_creatives
  FROM public.campaign_definitions AS inner_cd
  CROSS JOIN LATERAL jsonb_array_elements(inner_cd.creatives) WITH ORDINALITY AS t(elem, ord)
  GROUP BY inner_cd.id
) AS mapped
WHERE cd.id = mapped.id
  AND jsonb_typeof(cd.creatives) = 'array'
  AND jsonb_array_length(cd.creatives) > 0;
