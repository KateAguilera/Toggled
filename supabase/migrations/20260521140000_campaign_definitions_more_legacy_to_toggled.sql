-- Map remaining legacy `layout_type` slugs (e.g. spring_refresh: editorial_single_image,
-- generic_side_by_side, centered_single_image) to Toggled `toggled:{layout}:{theme}`.
-- Rows already on `toggled:*` or long prose layout briefs are unchanged (ELSE branch).

UPDATE public.campaign_definitions AS cd
SET creatives = mapped.new_creatives
FROM (
  SELECT
    inner_cd.id,
    jsonb_agg(
      CASE (elem->>'layout_type')
        WHEN 'generic_single_image' THEN elem || '{"layout_type":"toggled:hero:studio-minimal"}'::jsonb
        WHEN 'editorial_single_image' THEN elem || '{"layout_type":"toggled:hero:studio-minimal"}'::jsonb
        WHEN 'centered_single_image' THEN elem || '{"layout_type":"toggled:hero:downtown-muse"}'::jsonb
        WHEN 'full_bleed_image' THEN elem || '{"layout_type":"toggled:hero:studio-minimal"}'::jsonb
        WHEN 'split_colour_panel' THEN elem || '{"layout_type":"toggled:hero:studio-minimal"}'::jsonb
        WHEN 'promo_card' THEN elem || '{"layout_type":"toggled:promo:studio-minimal"}'::jsonb
        WHEN 'quote_card' THEN elem || '{"layout_type":"toggled:quote:night-luxe"}'::jsonb
        WHEN 'generic_side_by_side' THEN elem || '{"layout_type":"toggled:split:downtown-muse"}'::jsonb
        WHEN 'generic_stacked' THEN elem || '{"layout_type":"toggled:promo:downtown-muse"}'::jsonb
        WHEN 'three_image_grid' THEN elem || '{"layout_type":"toggled:grid:studio-minimal"}'::jsonb
        WHEN 'before_after' THEN elem || '{"layout_type":"toggled:split:downtown-muse"}'::jsonb
        WHEN 'bold_text_only' THEN elem || '{"layout_type":"toggled:type:studio-minimal"}'::jsonb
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
