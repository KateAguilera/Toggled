-- Gate A1 verification: active onboarded workspaces must have valid brand_card rows.
-- Run after applying 20260622090000_add_brand_card_phase_a.sql.
--
-- Expected Gate A1 pass condition:
--   invalid_brand_card_count = 0
-- The final query returns backfilled/defaulted cards that still deserve human review
-- before Gate A2 parity rendering.

WITH active_workspaces AS (
  SELECT DISTINCT w.id AS workspace_id
  FROM public.workspaces w
  JOIN public.user_subscriptions us ON us.user_id = w.owner_id
  WHERE w.onboarding_completed = true
    AND (us.beta_user = true OR us.account_status = 'subscribed')
),
cards AS (
  SELECT
    aw.workspace_id,
    ba.brand_card,
    ba.brand_card_source
  FROM active_workspaces aw
  LEFT JOIN public.brand_assets ba ON ba.workspace_id = aw.workspace_id
),
checks AS (
  SELECT
    workspace_id,
    brand_card,
    brand_card_source,
    ARRAY_REMOVE(ARRAY[
      CASE WHEN brand_card IS NULL THEN 'missing_card' END,
      CASE WHEN COALESCE(brand_card->>'schemaVersion', '') <> '1' THEN 'invalid_schema_version' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'workspaceId'), ''), '') = '' THEN 'missing_workspace_id' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'workspaceId'), ''), '') <> workspace_id::text THEN 'workspace_id_mismatch' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'brandName'), ''), '') = '' THEN 'missing_brand_name' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,background}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_background' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,surface}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_surface' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,ink}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_ink' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,accent}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_accent' END,
      CASE
        WHEN COALESCE(jsonb_typeof(brand_card #> '{palette,neutrals}'), '') <> 'array'
          OR jsonb_array_length(
            CASE
              WHEN jsonb_typeof(brand_card #> '{palette,neutrals}') = 'array'
                THEN brand_card #> '{palette,neutrals}'
              ELSE '[]'::jsonb
            END
          ) < 3
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(
              CASE
                WHEN jsonb_typeof(brand_card #> '{palette,neutrals}') = 'array'
                  THEN brand_card #> '{palette,neutrals}'
                ELSE '[]'::jsonb
              END
            ) AS neutral(hex)
            WHERE neutral.hex !~ '^#[0-9A-F]{6}$'
          )
        THEN 'invalid_palette_neutrals'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,headingFontId}', '') NOT IN (
          'font_inter',
          'font_dm_sans',
          'font_playfair',
          'font_bebas',
          'font_poppins',
          'font_nunito',
          'font_cormorant',
          'font_montserrat',
          'font_oswald'
        ) THEN 'invalid_heading_font_id'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,labelFontId}', '') NOT IN (
          'font_inter',
          'font_dm_sans',
          'font_playfair',
          'font_bebas',
          'font_poppins',
          'font_nunito',
          'font_cormorant',
          'font_montserrat',
          'font_oswald'
        ) THEN 'invalid_label_font_id'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,headingCategory}', '') NOT IN (
          'high-contrast-serif',
          'humanist-serif',
          'geometric-sans',
          'grotesque-sans',
          'rounded-sans',
          'script'
        ) THEN 'invalid_heading_category'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,labelCategory}', '') NOT IN (
          'tracked-caps',
          'small-caps',
          'sentence-sans'
        ) THEN 'invalid_label_category'
      END,
      CASE WHEN COALESCE(brand_card #>> '{typography,headingCase}', '') NOT IN ('title', 'sentence', 'upper') THEN 'invalid_heading_case' END,
      CASE WHEN COALESCE(brand_card #>> '{typography,emphasis}', '') NOT IN ('italic', 'weight', 'none') THEN 'invalid_typography_emphasis' END,
      CASE WHEN COALESCE(brand_card #>> '{shape,corners}', '') NOT IN ('sharp', 'soft', 'pill') THEN 'invalid_shape_corners' END,
      CASE WHEN COALESCE(brand_card #>> '{shape,density}', '') NOT IN ('airy', 'balanced', 'dense') THEN 'invalid_shape_density' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,temperature}', '') NOT IN ('warm', 'neutral', 'cool') THEN 'invalid_photo_temperature' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,brightness}', '') NOT IN ('bright', 'natural', 'moody') THEN 'invalid_photo_brightness' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,contrast}', '') NOT IN ('low', 'medium', 'high') THEN 'invalid_photo_contrast' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'preferredLayoutStyle'), ''), '') = '' THEN 'missing_preferred_layout_style' END,
      CASE WHEN COALESCE(jsonb_typeof(brand_card->'avoid'), '') <> 'array' THEN 'invalid_avoid_array' END,
      CASE WHEN COALESCE(jsonb_typeof(brand_card->'moodTags'), '') <> 'array' THEN 'invalid_mood_tags_array' END,
      CASE
        WHEN COALESCE(jsonb_typeof(brand_card->'confidence'), '') <> 'object'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,overall}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,palette}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,typography}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,photo}'), '') <> 'number'
        THEN 'invalid_confidence'
      END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card #>> '{timestamps,createdAt}'), ''), '') = '' THEN 'missing_created_timestamp' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card #>> '{timestamps,updatedAt}'), ''), '') = '' THEN 'missing_updated_timestamp' END,
      CASE
        WHEN (brand_card #> '{timestamps,confirmedAt}') IS NOT NULL
          AND jsonb_typeof(brand_card #> '{timestamps,confirmedAt}') NOT IN ('string', 'null')
        THEN 'invalid_confirmed_timestamp'
      END
    ], NULL) AS invalid_reasons
  FROM cards
),
invalid AS (
  SELECT *
  FROM checks
  WHERE cardinality(invalid_reasons) > 0
)
SELECT
  (SELECT count(*) FROM active_workspaces) AS active_workspace_count,
  (SELECT count(*) FROM invalid) AS invalid_brand_card_count,
  CASE WHEN (SELECT count(*) FROM invalid) = 0 THEN 'PASS' ELSE 'FAIL' END AS gate_a1_status;

WITH active_workspaces AS (
  SELECT DISTINCT w.id AS workspace_id
  FROM public.workspaces w
  JOIN public.user_subscriptions us ON us.user_id = w.owner_id
  WHERE w.onboarding_completed = true
    AND (us.beta_user = true OR us.account_status = 'subscribed')
),
cards AS (
  SELECT
    aw.workspace_id,
    ba.brand_card,
    ba.brand_card_source
  FROM active_workspaces aw
  LEFT JOIN public.brand_assets ba ON ba.workspace_id = aw.workspace_id
),
checks AS (
  SELECT
    workspace_id,
    brand_card,
    brand_card_source,
    ARRAY_REMOVE(ARRAY[
      CASE WHEN brand_card IS NULL THEN 'missing_card' END,
      CASE WHEN COALESCE(brand_card->>'schemaVersion', '') <> '1' THEN 'invalid_schema_version' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'workspaceId'), ''), '') = '' THEN 'missing_workspace_id' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'workspaceId'), ''), '') <> workspace_id::text THEN 'workspace_id_mismatch' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'brandName'), ''), '') = '' THEN 'missing_brand_name' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,background}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_background' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,surface}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_surface' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,ink}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_ink' END,
      CASE WHEN NOT COALESCE((brand_card #>> '{palette,accent}') ~ '^#[0-9A-F]{6}$', false) THEN 'invalid_palette_accent' END,
      CASE
        WHEN COALESCE(jsonb_typeof(brand_card #> '{palette,neutrals}'), '') <> 'array'
          OR jsonb_array_length(
            CASE
              WHEN jsonb_typeof(brand_card #> '{palette,neutrals}') = 'array'
                THEN brand_card #> '{palette,neutrals}'
              ELSE '[]'::jsonb
            END
          ) < 3
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(
              CASE
                WHEN jsonb_typeof(brand_card #> '{palette,neutrals}') = 'array'
                  THEN brand_card #> '{palette,neutrals}'
                ELSE '[]'::jsonb
              END
            ) AS neutral(hex)
            WHERE neutral.hex !~ '^#[0-9A-F]{6}$'
          )
        THEN 'invalid_palette_neutrals'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,headingFontId}', '') NOT IN (
          'font_inter',
          'font_dm_sans',
          'font_playfair',
          'font_bebas',
          'font_poppins',
          'font_nunito',
          'font_cormorant',
          'font_montserrat',
          'font_oswald'
        ) THEN 'invalid_heading_font_id'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,labelFontId}', '') NOT IN (
          'font_inter',
          'font_dm_sans',
          'font_playfair',
          'font_bebas',
          'font_poppins',
          'font_nunito',
          'font_cormorant',
          'font_montserrat',
          'font_oswald'
        ) THEN 'invalid_label_font_id'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,headingCategory}', '') NOT IN (
          'high-contrast-serif',
          'humanist-serif',
          'geometric-sans',
          'grotesque-sans',
          'rounded-sans',
          'script'
        ) THEN 'invalid_heading_category'
      END,
      CASE
        WHEN COALESCE(brand_card #>> '{typography,labelCategory}', '') NOT IN (
          'tracked-caps',
          'small-caps',
          'sentence-sans'
        ) THEN 'invalid_label_category'
      END,
      CASE WHEN COALESCE(brand_card #>> '{typography,headingCase}', '') NOT IN ('title', 'sentence', 'upper') THEN 'invalid_heading_case' END,
      CASE WHEN COALESCE(brand_card #>> '{typography,emphasis}', '') NOT IN ('italic', 'weight', 'none') THEN 'invalid_typography_emphasis' END,
      CASE WHEN COALESCE(brand_card #>> '{shape,corners}', '') NOT IN ('sharp', 'soft', 'pill') THEN 'invalid_shape_corners' END,
      CASE WHEN COALESCE(brand_card #>> '{shape,density}', '') NOT IN ('airy', 'balanced', 'dense') THEN 'invalid_shape_density' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,temperature}', '') NOT IN ('warm', 'neutral', 'cool') THEN 'invalid_photo_temperature' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,brightness}', '') NOT IN ('bright', 'natural', 'moody') THEN 'invalid_photo_brightness' END,
      CASE WHEN COALESCE(brand_card #>> '{photo,contrast}', '') NOT IN ('low', 'medium', 'high') THEN 'invalid_photo_contrast' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card->>'preferredLayoutStyle'), ''), '') = '' THEN 'missing_preferred_layout_style' END,
      CASE WHEN COALESCE(jsonb_typeof(brand_card->'avoid'), '') <> 'array' THEN 'invalid_avoid_array' END,
      CASE WHEN COALESCE(jsonb_typeof(brand_card->'moodTags'), '') <> 'array' THEN 'invalid_mood_tags_array' END,
      CASE
        WHEN COALESCE(jsonb_typeof(brand_card->'confidence'), '') <> 'object'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,overall}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,palette}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,typography}'), '') <> 'number'
          OR COALESCE(jsonb_typeof(brand_card #> '{confidence,photo}'), '') <> 'number'
        THEN 'invalid_confidence'
      END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card #>> '{timestamps,createdAt}'), ''), '') = '' THEN 'missing_created_timestamp' END,
      CASE WHEN COALESCE(NULLIF(btrim(brand_card #>> '{timestamps,updatedAt}'), ''), '') = '' THEN 'missing_updated_timestamp' END,
      CASE
        WHEN (brand_card #> '{timestamps,confirmedAt}') IS NOT NULL
          AND jsonb_typeof(brand_card #> '{timestamps,confirmedAt}') NOT IN ('string', 'null')
        THEN 'invalid_confirmed_timestamp'
      END
    ], NULL) AS invalid_reasons
  FROM cards
)
SELECT
  workspace_id,
  brand_card_source,
  invalid_reasons,
  brand_card
FROM checks
WHERE cardinality(invalid_reasons) > 0
ORDER BY workspace_id;

SELECT workspace_id, status, fallback_reasons, created_at
FROM public.brand_card_backfill_audit
WHERE status = 'defaulted'
ORDER BY created_at DESC, workspace_id;
