-- Fix existing campaign definitions (CTAs, creative_direction, tags/slots).
-- Scope: business_essentials, spring_refresh, new_client_welcome, slow_week_filler

-- 1) Add creative_direction for business_essentials and spring_refresh (without overwriting non-empty values).
UPDATE public.campaign_definitions
SET
  creative_direction = COALESCE(
    NULLIF(creative_direction, ''),
    'Clean, evergreen brand showcase. Photo-first. Spacious layouts with generous margins. Minimal decorative elements. Engagement-forward, not salesy.'
  ),
  updated_at = now()
WHERE id = 'business_essentials';

UPDATE public.campaign_definitions
SET
  creative_direction = COALESCE(
    NULLIF(creative_direction, ''),
    'Fresh, optimistic, clean editorial. Pastel accents only. Photo-first with light overlays and floating panels. Never shouty or salesy.'
  ),
  updated_at = now()
WHERE id = 'spring_refresh';

-- 2) Change Business Essentials CTAs from blank to soft engagement CTAs.
UPDATE public.campaign_definitions
SET
  creatives = jsonb_set(
    jsonb_set(
      jsonb_set(creatives, '{0,defaultCta}', '"Follow for more"'),
      '{1,defaultCta}',
      '"View services"'
    ),
    '{2,defaultCta}',
    '"Save this"'
  ),
  updated_at = now()
WHERE id = 'business_essentials';

-- 3) Restore preferred_tags and image_slots for new_client_welcome (preserve current layout_type prose + sentence-case headers).
UPDATE public.campaign_definitions
SET
  creatives = $json$[
    {
      "layout_type": "Single full bleed hero image covering the entire canvas. Large headline anchored bottom left over a soft dark gradient rising from the bottom third. Logo top left, handle bottom right. Image dominates.",
      "role": "introduction",
      "defaultHeader": "Welcome, We're So Glad You're Here.",
      "defaultDescription": "your next nail tech just found you.",
      "defaultCta": "book your first appointment",
      "preferred_tags": ["lifestyle", "salon_interior"],
      "image_slots": 1
    },
    {
      "layout_type": "Two images stacked vertically, equal height, small gap between. Short headline above the stack, supporting line and CTA below. Clean structured layout — feels like a services overview.",
      "role": "services",
      "defaultHeader": "Here's What We Do.",
      "defaultDescription": "everything your nails have been missing.",
      "defaultCta": "see full menu",
      "preferred_tags": ["salon_interior", "nail_set", "nail_set_pastel"],
      "image_slots": 2
    },
    {
      "layout_type": "Single full bleed image top two thirds of canvas. Bottom third is a clean solid brand-coloured panel containing offer details in contrasting text. Clear and considered.",
      "role": "offer",
      "defaultHeader": "A Little Something for New Clients.",
      "defaultDescription": "because first times should feel special.",
      "defaultCta": "claim your offer",
      "preferred_tags": ["nail_set", "nail_set_pastel"],
      "image_slots": 1
    },
    {
      "layout_type": "Single full bleed image soft and slightly muted as background. Large testimonial quote centred on canvas in brand font, client first name small below. Text is the hero here.",
      "role": "social_proof",
      "defaultHeader": "Don't Just Take Our Word for It.",
      "defaultDescription": "our clients keep coming back for a reason.",
      "defaultCta": "book now",
      "preferred_tags": ["nail_set", "lifestyle"],
      "image_slots": 1
    },
    {
      "layout_type": "Single full bleed image. Bold headline large bottom left over gradient overlay. CTA button prominent bottom right. Direct and confident final push.",
      "role": "cta",
      "defaultHeader": "Ready When You Are.",
      "defaultDescription": "slots are limited — don't wait.",
      "defaultCta": "book your first appointment",
      "preferred_tags": ["nail_set", "nail_set_bold"],
      "image_slots": 1
    }
  ]$json$::jsonb,
  updated_at = now()
WHERE id = 'new_client_welcome';

-- 4) Restore preferred_tags and image_slots for slow_week_filler (preserve current layout_type prose + sentence-case headers).
UPDATE public.campaign_definitions
SET
  creatives = $json$[
    {
      "layout_type": "Single full bleed image. Oversized headline dominates the top two thirds of the canvas in heavy brand font. Slot info or date large and clear in bottom third over a solid brand colour band.",
      "role": "slot_drop",
      "defaultHeader": "Just Had a Cancellation.",
      "defaultDescription": "someone's luck is about to change.",
      "defaultCta": "grab the slot",
      "preferred_tags": ["nail_set", "nail_set_bold"],
      "image_slots": 1
    },
    {
      "layout_type": "Single full bleed image as background. Large contrasting text block floats centre canvas with offer details. High contrast, punchy. Nothing subtle about it.",
      "role": "flash_offer",
      "defaultHeader": "Quiet Week. Your Gain.",
      "defaultDescription": "limited slots, limited time. you know what to do.",
      "defaultCta": "book this week",
      "preferred_tags": ["nail_set", "lifestyle"],
      "image_slots": 1
    },
    {
      "layout_type": "Two images side by side, equal width. Bold availability text sits above both images spanning full width. Days or times listed clearly below in brand font.",
      "role": "availability",
      "defaultHeader": "This Week's Open Slots.",
      "defaultDescription": "don't sleep on these.",
      "defaultCta": "claim yours",
      "preferred_tags": ["nail_set", "nail_set_pastel"],
      "image_slots": 2
    },
    {
      "layout_type": "Single full bleed image. Soft overlay. Results headline large centre canvas. Smaller follow instruction text below. FOMO and social proof in one layout.",
      "role": "results",
      "defaultHeader": "Filled in 20 Minutes.",
      "defaultDescription": "turn on post notifications so you don't miss the next one.",
      "defaultCta": "follow for slot drops",
      "preferred_tags": ["nail_set", "lifestyle"],
      "image_slots": 1
    }
  ]$json$::jsonb,
  updated_at = now()
WHERE id = 'slow_week_filler';

-- 5) Backfill existing campaigns.creative_direction when missing (do not overwrite).
UPDATE public.campaigns AS c
SET creative_direction = d.creative_direction
FROM public.campaign_definitions AS d
WHERE
  c.preset_id = d.id
  AND (c.creative_direction IS NULL OR btrim(c.creative_direction) = '')
  AND d.creative_direction IS NOT NULL
  AND btrim(d.creative_direction) <> ''
  AND d.id IN ('business_essentials', 'spring_refresh', 'new_client_welcome', 'slow_week_filler');

