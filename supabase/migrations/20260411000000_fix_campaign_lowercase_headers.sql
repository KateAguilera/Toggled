-- Remove "all lowercase, " from ai_prompt in campaign_definitions
-- and update defaultHeader values to sentence case.

-- Fix slow_week_filler
UPDATE public.campaign_definitions
SET ai_prompt = REPLACE(ai_prompt, 'all lowercase, ', ''),
    creatives = '[
    {
      "layout_type": "Single full bleed image. Oversized headline dominates the top two thirds of the canvas in heavy brand font. Slot info or date large and clear in bottom third over a solid brand colour band.",
      "role": "slot_drop",
      "defaultHeader": "Just Had a Cancellation.",
      "defaultDescription": "someone''s luck is about to change.",
      "defaultCta": "grab the slot"
    },
    {
      "layout_type": "Single full bleed image as background. Large contrasting text block floats centre canvas with offer details. High contrast, punchy. Nothing subtle about it.",
      "role": "flash_offer",
      "defaultHeader": "Quiet Week. Your Gain.",
      "defaultDescription": "limited slots, limited time. you know what to do.",
      "defaultCta": "book this week"
    },
    {
      "layout_type": "Two images side by side, equal width. Bold availability text sits above both images spanning full width. Days or times listed clearly below in brand font.",
      "role": "availability",
      "defaultHeader": "This Week''s Open Slots.",
      "defaultDescription": "don''t sleep on these.",
      "defaultCta": "claim yours"
    },
    {
      "layout_type": "Single full bleed image. Soft overlay. Results headline large centre canvas. Smaller follow instruction text below. FOMO and social proof in one layout.",
      "role": "results",
      "defaultHeader": "Filled in 20 Minutes.",
      "defaultDescription": "turn on post notifications so you don''t miss the next one.",
      "defaultCta": "follow for slot drops"
    }
  ]'::jsonb
WHERE id = 'slow_week_filler';
-- Fix new_client_welcome
UPDATE public.campaign_definitions
SET ai_prompt = REPLACE(ai_prompt, 'all lowercase, ', ''),
    creatives = '[
    {
      "layout_type": "Single full bleed hero image covering the entire canvas. Large headline anchored bottom left over a soft dark gradient rising from the bottom third. Logo top left, handle bottom right. Image dominates.",
      "role": "introduction",
      "defaultHeader": "Welcome, We''re So Glad You''re Here.",
      "defaultDescription": "your next nail tech just found you.",
      "defaultCta": "book your first appointment"
    },
    {
      "layout_type": "Two images stacked vertically, equal height, small gap between. Short headline above the stack, supporting line and CTA below. Clean structured layout — feels like a services overview.",
      "role": "services",
      "defaultHeader": "Here''s What We Do.",
      "defaultDescription": "everything your nails have been missing.",
      "defaultCta": "see full menu"
    },
    {
      "layout_type": "Single full bleed image top two thirds of canvas. Bottom third is a clean solid brand-coloured panel containing offer details in contrasting text. Clear and considered.",
      "role": "offer",
      "defaultHeader": "A Little Something for New Clients.",
      "defaultDescription": "because first times should feel special.",
      "defaultCta": "claim your offer"
    },
    {
      "layout_type": "Single full bleed image soft and slightly muted as background. Large testimonial quote centred on canvas in brand font, client first name small below. Text is the hero here.",
      "role": "social_proof",
      "defaultHeader": "Don''t Just Take Our Word for It.",
      "defaultDescription": "our clients keep coming back for a reason.",
      "defaultCta": "book now"
    },
    {
      "layout_type": "Single full bleed image. Bold headline large bottom left over gradient overlay. CTA button prominent bottom right. Direct and confident final push.",
      "role": "cta",
      "defaultHeader": "Ready When You Are.",
      "defaultDescription": "slots are limited — don''t wait.",
      "defaultCta": "book your first appointment"
    }
  ]'::jsonb
WHERE id = 'new_client_welcome';
