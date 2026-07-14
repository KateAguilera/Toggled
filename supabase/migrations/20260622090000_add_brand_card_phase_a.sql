-- Phase A: seed canonical brand cards while legacy style_profile_cache remains live.
-- The legacy profile is a one-time seed for brand_card, never a parallel living input.

ALTER TABLE public.brand_assets
  ADD COLUMN IF NOT EXISTS brand_card jsonb,
  ADD COLUMN IF NOT EXISTS brand_card_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS brand_card_derived_at timestamptz,
  ADD COLUMN IF NOT EXISTS brand_card_source text;

COMMENT ON COLUMN public.brand_assets.brand_card IS
  'Canonical visual identity card. Auto-derived unconfirmed cards are valid render inputs; NULL brand_card_confirmed_at must never fall back to style_profile_cache.';
COMMENT ON COLUMN public.brand_assets.brand_card_confirmed_at IS
  'Set only by explicit user confirmation/edit UI. NULL means auto-derived but still usable for rendering.';
COMMENT ON COLUMN public.brand_assets.brand_card_derived_at IS
  'Timestamp for the one-time legacy-to-brand-card seed.';
COMMENT ON COLUMN public.brand_assets.brand_card_source IS
  'Seed/edit source for brand_card. Legacy values are one-time migration seeds, not living inputs.';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'brand_assets_brand_card_source_check'
  ) THEN
    ALTER TABLE public.brand_assets
      ADD CONSTRAINT brand_assets_brand_card_source_check
      CHECK (
        brand_card_source IS NULL OR
        brand_card_source IN (
          'legacy_style_profile_cache',
          'brand_settings_fallback',
          'safe_defaults',
          'user_confirmed',
          'user_edit'
        )
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.runtime_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT runtime_config_brand_source_check
    CHECK (key <> 'brand_source' OR value IN ('legacy', 'brand_card'))
);

COMMENT ON TABLE public.runtime_config IS
  'Runtime cutover switches. brand_source is the single reversible switch for legacy vs brand_card visual identity.';

ALTER TABLE public.runtime_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated users can read runtime config" ON public.runtime_config;
CREATE POLICY "authenticated users can read runtime config"
  ON public.runtime_config
  FOR SELECT
  TO authenticated
  USING (true);

INSERT INTO public.runtime_config (key, value)
VALUES ('brand_source', 'legacy')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.brand_card_backfill_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('seeded', 'defaulted')),
  fallback_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  brand_card jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.brand_card_backfill_audit IS
  'Phase A audit trail for one-time style_profile_cache to brand_card backfill. Review defaulted workspaces before Gate A2.';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'brand_card_backfill_audit_workspace_key'
  ) THEN
    ALTER TABLE public.brand_card_backfill_audit
      ADD CONSTRAINT brand_card_backfill_audit_workspace_key UNIQUE (workspace_id);
  END IF;
END $$;

ALTER TABLE public.brand_card_backfill_audit ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_brand_card_backfill_audit_workspace
  ON public.brand_card_backfill_audit (workspace_id);

CREATE OR REPLACE FUNCTION public.toggled_brand_card_hex(raw text, fallback text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v text := btrim(COALESCE(raw, ''));
  short text;
BEGIN
  IF v ~ '^#[0-9A-Fa-f]{6}$' THEN
    RETURN upper(v);
  END IF;
  IF v ~ '^#[0-9A-Fa-f]{3}$' THEN
    short := substring(v from 2);
    RETURN upper('#' || substring(short from 1 for 1) || substring(short from 1 for 1) ||
      substring(short from 2 for 1) || substring(short from 2 for 1) ||
      substring(short from 3 for 1) || substring(short from 3 for 1));
  END IF;
  RETURN fallback;
END;
$$;

CREATE OR REPLACE FUNCTION public.toggled_brand_card_font_id(raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v text := lower(COALESCE(raw, ''));
BEGIN
  IF v LIKE '%playfair%' OR v LIKE '%bodoni%' OR v LIKE '%baskerville%' OR
     v LIKE '%fraunces%' OR v LIKE '%spectral%' THEN
    RETURN 'font_playfair';
  END IF;
  IF v LIKE '%bebas%' OR v LIKE '%anton%' THEN
    RETURN 'font_bebas';
  END IF;
  IF v LIKE '%oswald%' THEN
    RETURN 'font_oswald';
  END IF;
  IF v LIKE '%poppins%' OR v LIKE '%outfit%' OR
     v LIKE '%jakarta%' OR v LIKE '%jost%' OR v LIKE '%urbanist%' THEN
    RETURN 'font_poppins';
  END IF;
  IF v LIKE '%nunito%' THEN
    RETURN 'font_nunito';
  END IF;
  IF v LIKE '%cormorant%' OR v LIKE '%garamond%' OR v LIKE '%lora%' THEN
    RETURN 'font_cormorant';
  END IF;
  IF v LIKE '%montserrat%' THEN
    RETURN 'font_montserrat';
  END IF;
  IF v LIKE '%inter%' THEN
    RETURN 'font_inter';
  END IF;
  IF v LIKE '%dm sans%' OR v LIKE '%work sans%' OR v LIKE '%source sans%' OR
     v LIKE '%open sans%' OR v LIKE '%lato%' OR v LIKE '%raleway%' THEN
    RETURN 'font_dm_sans';
  END IF;
  RETURN 'font_dm_sans';
END;
$$;

CREATE OR REPLACE FUNCTION public.toggled_brand_card_heading_category(raw_font text, raw_heading_style text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  font text := lower(COALESCE(raw_font, ''));
  heading text := lower(COALESCE(raw_heading_style, ''));
BEGIN
  IF font LIKE '%cormorant%' OR font LIKE '%garamond%' OR font LIKE '%lora%' THEN
    RETURN 'humanist-serif';
  END IF;
  IF font LIKE '%playfair%' OR font LIKE '%bodoni%' OR font LIKE '%baskerville%' OR
     heading = 'serif-elegant' THEN
    RETURN 'high-contrast-serif';
  END IF;
  IF font LIKE '%nunito%' THEN
    RETURN 'rounded-sans';
  END IF;
  IF font LIKE '%poppins%' OR font LIKE '%montserrat%' OR font LIKE '%outfit%' THEN
    RETURN 'geometric-sans';
  END IF;
  IF heading IN ('bold-uppercase', 'heavy-condensed') THEN
    RETURN 'grotesque-sans';
  END IF;
  RETURN 'geometric-sans';
END;
$$;

CREATE OR REPLACE FUNCTION public.toggled_brand_card_mood_tags(visual_world text, layout_mood text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v text := lower(COALESCE(visual_world, ''));
  m text := lower(COALESCE(layout_mood, ''));
  tags text[];
BEGIN
  tags := CASE
    WHEN v = 'y2k_webcore' THEN ARRAY['playful', 'bold', 'fun']
    WHEN v = 'soft_luxury' THEN ARRAY['luxe', 'soft', 'editorial']
    WHEN v = 'bold_editorial' THEN ARRAY['editorial', 'bold']
    WHEN v = 'clinical_minimal' THEN ARRAY['clean', 'minimal']
    WHEN v = 'clean_premium' THEN ARRAY['clean', 'luxe']
    WHEN m = 'playful' THEN ARRAY['playful', 'fun']
    WHEN m = 'bold' THEN ARRAY['bold']
    WHEN m = 'premium' THEN ARRAY['luxe', 'clean']
    WHEN m = 'minimal' THEN ARRAY['minimal', 'clean']
    WHEN m = 'editorial' THEN ARRAY['editorial']
    ELSE ARRAY['clean']
  END;
  RETURN to_jsonb(tags);
END;
$$;

INSERT INTO public.brand_assets (workspace_id)
SELECT w.id AS workspace_id
FROM public.workspaces w
JOIN public.user_subscriptions us ON us.user_id = w.owner_id
WHERE w.onboarding_completed = true
  AND (us.beta_user = true OR us.account_status = 'subscribed')
ON CONFLICT (workspace_id) DO NOTHING;

WITH active_workspaces AS (
  SELECT w.id AS workspace_id
  FROM public.workspaces w
  JOIN public.user_subscriptions us ON us.user_id = w.owner_id
  WHERE w.onboarding_completed = true
    AND (us.beta_user = true OR us.account_status = 'subscribed')
),
settings AS (
  SELECT
    aw.workspace_id,
    bs.primary_colour,
    bs.secondary_colour,
    bs.preferred_on_image_text_colour,
    bs.font_family,
    bs.logo_url,
    bs.business_name,
    bs.brand_name,
    bs.brand_vibe,
    bs.layout_family,
    bs.campaign_defaults,
    bs.created_at,
    bs.updated_at
  FROM active_workspaces aw
  LEFT JOIN public.brand_settings bs ON bs.workspace_id = aw.workspace_id
),
assets AS (
  SELECT
    ba.workspace_id,
    ba.style_profile_cache,
    ba.logo_url AS asset_logo_url,
    ba.brand_card
  FROM public.brand_assets ba
  JOIN active_workspaces aw ON aw.workspace_id = ba.workspace_id
),
legacy_profiles AS (
  SELECT
    a.workspace_id,
    CASE
      WHEN jsonb_typeof(a.style_profile_cache) = 'object'
        AND a.style_profile_cache->>'schemaVersion' = '2'
        AND jsonb_typeof(a.style_profile_cache->'styles') = 'array'
      THEN COALESCE(
        (
          SELECT style_entry->'profile'
          FROM jsonb_array_elements(a.style_profile_cache->'styles') AS style_entry
          WHERE style_entry->>'id' = COALESCE(a.style_profile_cache->>'activeStyleId', 'normal')
          LIMIT 1
        ),
        (
          SELECT style_entry->'profile'
          FROM jsonb_array_elements(a.style_profile_cache->'styles') AS style_entry
          WHERE style_entry->>'id' = 'normal'
          LIMIT 1
        ),
        (
          SELECT style_entry->'profile'
          FROM jsonb_array_elements(a.style_profile_cache->'styles') AS style_entry
          LIMIT 1
        )
      )
      WHEN jsonb_typeof(a.style_profile_cache) = 'object' THEN a.style_profile_cache
      ELSE NULL
    END AS profile
  FROM assets a
),
brand_cards AS (
  SELECT
    s.workspace_id,
    jsonb_build_object(
      'schemaVersion', 1,
      'workspaceId', s.workspace_id,
      'brandName', COALESCE(NULLIF(btrim(s.business_name), ''), NULLIF(btrim(s.brand_name), ''), 'Your brand'),
      'palette', jsonb_build_object(
        'background', public.toggled_brand_card_hex(lp.profile->>'backgroundColor', '#F7F1EA'),
        'surface', public.toggled_brand_card_hex(lp.profile->>'surfaceColor', '#FFFDFC'),
        'ink', public.toggled_brand_card_hex(lp.profile->>'textColor', '#2A2320'),
        'accent', public.toggled_brand_card_hex(
          COALESCE(lp.profile->>'accentColor', s.preferred_on_image_text_colour, s.primary_colour),
          '#D7B8A5'
        ),
        'neutrals', (
          SELECT COALESCE(jsonb_agg(hex ORDER BY first_ord), '["#6F625D", "#DED3CC", "#F7F1EA"]'::jsonb)
          FROM (
            SELECT hex, min(ord) AS first_ord
            FROM (
              SELECT public.toggled_brand_card_hex(value, '') AS hex, ord
              FROM unnest(ARRAY[
                lp.profile->>'mutedTextColor',
                lp.profile->>'borderColor',
                s.secondary_colour,
                '#6F625D',
                '#DED3CC',
                '#F7F1EA'
              ]) WITH ORDINALITY AS item(value, ord)
            ) neutral_candidates
            WHERE hex <> ''
            GROUP BY hex
            ORDER BY first_ord
            LIMIT 3
          ) neutral_values
        )
      ),
      'typography', jsonb_build_object(
        'headingCategory', public.toggled_brand_card_heading_category(
          COALESCE(lp.profile->>'fontFamily', s.font_family),
          lp.profile->>'headingStyle'
        ),
        'headingFontId', public.toggled_brand_card_font_id(COALESCE(lp.profile->>'fontFamily', s.font_family)),
        'labelCategory', CASE
          WHEN lp.profile->>'textCase' = 'uppercase' THEN 'tracked-caps'
          ELSE 'sentence-sans'
        END,
        'labelFontId', public.toggled_brand_card_font_id(COALESCE(lp.profile->>'labelFontFamily', lp.profile->>'fontFamily', s.font_family)),
        'headingCase', CASE
          WHEN lp.profile->>'textCase' = 'uppercase' THEN 'upper'
          WHEN lp.profile->>'textCase' = 'lowercase' THEN 'sentence'
          ELSE 'sentence'
        END,
        'emphasis', 'none'
      ),
      'shape', jsonb_build_object(
        'corners', CASE
          WHEN lp.profile->>'ctaRadiusClass' = 'rounded-full' THEN 'pill'
          WHEN lp.profile->>'radiusCard' IN ('16px', '0px') THEN 'sharp'
          ELSE 'soft'
        END,
        'density', CASE
          WHEN lp.profile->>'density' = 'compact' THEN 'dense'
          WHEN lp.profile->>'density' = 'airy' THEN 'airy'
          ELSE 'balanced'
        END
      ),
      'photo', jsonb_build_object(
        'temperature', 'neutral',
        'brightness', CASE
          WHEN COALESCE(CASE WHEN (lp.profile->>'imageBrightness') ~ '^[0-9]+(\.[0-9]+)?$' THEN (lp.profile->>'imageBrightness')::numeric END, 1) >= 1.04 THEN 'bright'
          WHEN COALESCE(CASE WHEN (lp.profile->>'imageBrightness') ~ '^[0-9]+(\.[0-9]+)?$' THEN (lp.profile->>'imageBrightness')::numeric END, 1) <= 0.92 THEN 'moody'
          ELSE 'natural'
        END,
        'contrast', CASE
          WHEN COALESCE(CASE WHEN (lp.profile->>'imageContrast') ~ '^[0-9]+(\.[0-9]+)?$' THEN (lp.profile->>'imageContrast')::numeric END, 1) >= 1.08 THEN 'high'
          WHEN COALESCE(CASE WHEN (lp.profile->>'imageContrast') ~ '^[0-9]+(\.[0-9]+)?$' THEN (lp.profile->>'imageContrast')::numeric END, 1) <= 0.95 THEN 'low'
          ELSE 'medium'
        END
      ),
      'logoUrl', COALESCE(s.logo_url, a.asset_logo_url),
      'preferredLayoutStyle', COALESCE(NULLIF(btrim(s.layout_family), ''), 'editorial-minimal'),
      'avoid', CASE
        WHEN jsonb_typeof(s.campaign_defaults->'avoid_phrases') = 'array' THEN s.campaign_defaults->'avoid_phrases'
        ELSE '[]'::jsonb
      END,
      'timestamps', jsonb_build_object(
        'createdAt', COALESCE(s.created_at, now()),
        'updatedAt', now(),
        'confirmedAt', NULL
      ),
      'moodTags', public.toggled_brand_card_mood_tags(lp.profile->>'visualWorldId', lp.profile->>'layoutMood'),
      'confidence', jsonb_build_object(
        'overall', CASE WHEN lp.profile IS NULL THEN 45 ELSE 80 END,
        'palette', CASE WHEN lp.profile IS NULL THEN 45 ELSE 80 END,
        'typography', CASE WHEN COALESCE(lp.profile->>'fontFamily', s.font_family) IS NULL THEN 45 ELSE 80 END,
        'shape', CASE WHEN lp.profile IS NULL THEN 45 ELSE 75 END,
        'photo', CASE WHEN lp.profile IS NULL THEN 45 ELSE 70 END,
        'moodTags', CASE WHEN lp.profile IS NULL THEN 45 ELSE 75 END
      ),
      'metadata', jsonb_build_object(
        'brandName', COALESCE(NULLIF(btrim(s.business_name), ''), NULLIF(btrim(s.brand_name), ''), 'Your brand'),
        'source', CASE
          WHEN lp.profile IS NOT NULL THEN 'legacy_style_profile_cache'
          WHEN s.primary_colour IS NOT NULL OR s.secondary_colour IS NOT NULL OR s.font_family IS NOT NULL THEN 'brand_settings_fallback'
          ELSE 'safe_defaults'
        END,
        'derivedAt', now(),
        'updatedAt', now(),
        'confirmed', false,
        'confirmedAt', NULL,
        'preferredLayoutStyle', COALESCE(NULLIF(btrim(s.layout_family), ''), 'editorial-minimal'),
        'brandVibe', s.brand_vibe,
        'avoid', CASE
          WHEN jsonb_typeof(s.campaign_defaults->'avoid_phrases') = 'array' THEN s.campaign_defaults->'avoid_phrases'
          ELSE '[]'::jsonb
        END
      )
    ) AS brand_card,
    CASE
      WHEN lp.profile IS NOT NULL THEN 'legacy_style_profile_cache'
      WHEN s.primary_colour IS NOT NULL OR s.secondary_colour IS NOT NULL OR s.font_family IS NOT NULL THEN 'brand_settings_fallback'
      ELSE 'safe_defaults'
    END AS source,
    (
      SELECT COALESCE(jsonb_agg(reason), '[]'::jsonb)
      FROM (
        SELECT reason
        FROM unnest(ARRAY[
          CASE WHEN lp.profile IS NULL THEN 'missing_legacy_profile' END,
          CASE WHEN COALESCE(lp.profile->>'fontFamily', s.font_family) IS NULL THEN 'font_defaulted' END,
          CASE WHEN COALESCE(lp.profile->>'accentColor', s.preferred_on_image_text_colour, s.primary_colour) IS NULL THEN 'accent_defaulted' END,
          CASE WHEN lp.profile->>'backgroundColor' IS NULL THEN 'background_defaulted' END,
          CASE WHEN lp.profile->>'textColor' IS NULL THEN 'ink_defaulted' END
        ]) AS reason
        WHERE reason IS NOT NULL
      ) reasons
    ) AS fallback_reasons
  FROM settings s
  JOIN assets a ON a.workspace_id = s.workspace_id
  LEFT JOIN legacy_profiles lp ON lp.workspace_id = s.workspace_id
),
updated_cards AS (
  SELECT
    ba.workspace_id,
    bc.brand_card,
    bc.source,
    bc.fallback_reasons
  FROM brand_cards bc
  JOIN public.brand_assets ba ON ba.workspace_id = bc.workspace_id
  WHERE ba.brand_card IS NULL
),
applied AS (
  UPDATE public.brand_assets ba
  SET
    brand_card = uc.brand_card,
    brand_card_derived_at = COALESCE(ba.brand_card_derived_at, now()),
    brand_card_source = uc.source
  FROM updated_cards uc
  WHERE ba.workspace_id = uc.workspace_id
  RETURNING uc.workspace_id, uc.brand_card, uc.source, uc.fallback_reasons
)
INSERT INTO public.brand_card_backfill_audit (workspace_id, status, fallback_reasons, brand_card)
SELECT
  workspace_id,
  CASE WHEN jsonb_array_length(fallback_reasons) > 0 THEN 'defaulted' ELSE 'seeded' END,
  fallback_reasons,
  brand_card
FROM applied
ON CONFLICT (workspace_id) DO UPDATE
SET
  status = EXCLUDED.status,
  fallback_reasons = EXCLUDED.fallback_reasons,
  brand_card = EXCLUDED.brand_card,
  created_at = now();
