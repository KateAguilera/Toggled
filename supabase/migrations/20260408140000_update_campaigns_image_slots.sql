-- Add image_slots (1 = single hero/background, 2 = two-up) to campaign definition creatives.

UPDATE public.campaign_definitions
SET creatives = '[
  {
    "layout_type": "Single full bleed hero image covering the entire canvas. Large headline anchored bottom left over a soft dark gradient rising from the bottom third. Logo top left, handle bottom right. Image dominates.",
    "role": "introduction",
    "defaultHeader": "welcome, we''re so glad you''re here.",
    "defaultDescription": "your next nail tech just found you.",
    "defaultCta": "book your first appointment",
    "preferred_tags": ["lifestyle", "salon_interior"],
    "image_slots": 1
  },
  {
    "layout_type": "Two images stacked vertically, equal height, small gap between. Short headline above the stack, supporting line and CTA below. Clean structured layout — feels like a services overview.",
    "role": "services",
    "defaultHeader": "here''s what we do.",
    "defaultDescription": "everything your nails have been missing.",
    "defaultCta": "see full menu",
    "preferred_tags": ["salon_interior", "lifestyle"],
    "image_slots": 2
  },
  {
    "layout_type": "Single full bleed image top two thirds of canvas. Bottom third is a clean solid brand-coloured panel containing offer details in contrasting text. Clear and considered.",
    "role": "offer",
    "defaultHeader": "a little something for new clients.",
    "defaultDescription": "because first times should feel special.",
    "defaultCta": "claim your offer",
    "preferred_tags": ["nail_set", "nail_set_pastel"],
    "image_slots": 1
  },
  {
    "layout_type": "Single full bleed image visible at full opacity with a light semi-transparent overlay only — image must remain clearly visible. Large testimonial quote centred on canvas in brand font, client first name small below. Text is the hero but image is always clearly seen.",
    "role": "social_proof",
    "defaultHeader": "don''t just take our word for it.",
    "defaultDescription": "our clients keep coming back for a reason.",
    "defaultCta": "book now",
    "preferred_tags": ["nail_set", "lifestyle"],
    "image_slots": 1
  },
  {
    "layout_type": "Single full bleed image. Bold headline large bottom left over gradient overlay. CTA button prominent bottom right. Direct and confident final push.",
    "role": "cta",
    "defaultHeader": "ready when you are.",
    "defaultDescription": "slots are limited — don''t wait.",
    "defaultCta": "book your first appointment",
    "preferred_tags": ["nail_set", "nail_set_bold"],
    "image_slots": 1
  }
]'::jsonb
WHERE id = 'new_client_welcome';

UPDATE public.campaign_definitions
SET creatives = '[
  {
    "layout_type": "Single full bleed image. Oversized headline dominates the top two thirds of the canvas in heavy brand font. Slot info or date large and clear in bottom third over a solid brand colour band.",
    "role": "slot_drop",
    "defaultHeader": "just had a cancellation.",
    "defaultDescription": "someone''s luck is about to change.",
    "defaultCta": "grab the slot",
    "preferred_tags": ["nail_set", "nail_set_bold"],
    "image_slots": 1
  },
  {
    "layout_type": "Single full bleed image as background. Large contrasting text block floats centre canvas with offer details. High contrast, punchy. Nothing subtle about it.",
    "role": "flash_offer",
    "defaultHeader": "quiet week. your gain.",
    "defaultDescription": "limited slots, limited time. you know what to do.",
    "defaultCta": "book this week",
    "preferred_tags": ["nail_set", "lifestyle"],
    "image_slots": 1
  },
  {
    "layout_type": "Two images side by side, equal width. Bold availability text sits above both images spanning full width. Days or times listed clearly below in brand font.",
    "role": "availability",
    "defaultHeader": "this week''s open slots.",
    "defaultDescription": "don''t sleep on these.",
    "defaultCta": "claim yours",
    "preferred_tags": ["nail_set", "nail_set_pastel"],
    "image_slots": 2
  },
  {
    "layout_type": "Single full bleed image visible at full opacity with a light semi-transparent overlay only — image must remain clearly visible. Results headline large centre canvas. Smaller follow instruction text below. FOMO and social proof in one layout.",
    "role": "results",
    "defaultHeader": "filled in 20 minutes.",
    "defaultDescription": "turn on post notifications so you don''t miss the next one.",
    "defaultCta": "follow for slot drops",
    "preferred_tags": ["nail_set", "lifestyle"],
    "image_slots": 1
  }
]'::jsonb
WHERE id = 'slow_week_filler';
