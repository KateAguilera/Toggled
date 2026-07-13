-- Structured Campaign Memory for Radar recommendations and campaign generation.
-- Flat business-memory columns remain for backwards compatibility.

ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS service_menu jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS proof_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS booking_preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS campaign_defaults jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS memory_updated_at timestamptz;

COMMENT ON COLUMN public.brand_settings.service_menu IS
  'Structured campaign memory: services with category, price, duration, priority, best_for, and seasonal tags.';

COMMENT ON COLUMN public.brand_settings.proof_points IS
  'Structured campaign memory: reusable client-result examples for proof-led campaigns.';

COMMENT ON COLUMN public.brand_settings.booking_preferences IS
  'Structured campaign memory: booking link, CTA, lead time, quiet periods, and preferred booking method.';

COMMENT ON COLUMN public.brand_settings.campaign_defaults IS
  'Structured campaign memory: preferred goal, current offer, terms, expiry, must-mention phrases, and avoid phrases.';

COMMENT ON COLUMN public.brand_settings.memory_updated_at IS
  'Timestamp for the last Campaign Memory save.';

WITH expanded_services AS (
  SELECT
    bs.id,
    jsonb_agg(
      jsonb_build_object(
        'name', service_name,
        'priority',
          CASE
            WHEN NULLIF(trim(bs.most_profitable_service), '') IS NULL THEN false
            ELSE lower(service_name) = lower(trim(bs.most_profitable_service))
          END,
        'seasonal_tags', '[]'::jsonb
      )
      ORDER BY service_ord
    ) AS next_service_menu
  FROM public.brand_settings bs
  CROSS JOIN LATERAL unnest(COALESCE(bs.key_services, '{}'::text[])) WITH ORDINALITY AS services(service_name, service_ord)
  WHERE jsonb_array_length(COALESCE(bs.service_menu, '[]'::jsonb)) = 0
    AND NULLIF(trim(service_name), '') IS NOT NULL
  GROUP BY bs.id
)
UPDATE public.brand_settings bs
SET service_menu = expanded_services.next_service_menu
FROM expanded_services
WHERE bs.id = expanded_services.id;

UPDATE public.brand_settings
SET booking_preferences = jsonb_strip_nulls(
  jsonb_build_object(
    'booking_link', NULLIF(trim(COALESCE(booking_link, '')), ''),
    'lead_time', NULLIF(trim(COALESCE(booking_lead_time, '')), ''),
    'quiet_periods', NULLIF(trim(COALESCE(quiet_periods, '')), '')
  )
)
WHERE COALESCE(booking_preferences, '{}'::jsonb) = '{}'::jsonb
  AND (
    NULLIF(trim(COALESCE(booking_link, '')), '') IS NOT NULL
    OR NULLIF(trim(COALESCE(booking_lead_time, '')), '') IS NOT NULL
    OR NULLIF(trim(COALESCE(quiet_periods, '')), '') IS NOT NULL
  );

UPDATE public.brand_settings
SET campaign_defaults = jsonb_strip_nulls(
  jsonb_build_object(
    'current_offer', NULLIF(trim(COALESCE(current_offer, '')), ''),
    'preferred_goal', NULLIF(trim(COALESCE(preferred_content_goal, '')), '')
  )
)
WHERE COALESCE(campaign_defaults, '{}'::jsonb) = '{}'::jsonb
  AND (
    NULLIF(trim(COALESCE(current_offer, '')), '') IS NOT NULL
    OR NULLIF(trim(COALESCE(preferred_content_goal, '')), '') IS NOT NULL
  );

UPDATE public.brand_settings
SET memory_updated_at = COALESCE(memory_updated_at, updated_at, created_at, now())
WHERE memory_updated_at IS NULL
  AND (
    jsonb_array_length(COALESCE(service_menu, '[]'::jsonb)) > 0
    OR jsonb_array_length(COALESCE(proof_points, '[]'::jsonb)) > 0
    OR COALESCE(booking_preferences, '{}'::jsonb) <> '{}'::jsonb
    OR COALESCE(campaign_defaults, '{}'::jsonb) <> '{}'::jsonb
  );
