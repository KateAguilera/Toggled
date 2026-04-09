INSERT INTO public.campaign_definitions (
  id,
  title,
  description,
  category,
  active_window,
  priority,
  creative_direction,
  creatives,
  ai_prompt
) VALUES (
  'new_client_welcome',
  'New Client Welcome',
  'Attract and convert first-time clients with a warm, confident introduction to your nail business.',
  'evergreen',
  NULL,
  10,
  'Single hero image compositions throughout. Images given space to breathe — never heavily overlaid with text. Text sits below or alongside imagery with generous margins. Clean and uncluttered. First impression energy.',
  '[
    {
      "layout_type": "Single full bleed hero image covering the entire canvas. Large headline anchored bottom left over a soft dark gradient rising from the bottom third. Logo top left, handle bottom right. Image dominates.",
      "role": "introduction",
      "defaultHeader": "welcome, we''re so glad you''re here.",
      "defaultDescription": "your next nail tech just found you.",
      "defaultCta": "book your first appointment"
    },
    {
      "layout_type": "Two images stacked vertically, equal height, small gap between. Short headline above the stack, supporting line and CTA below. Clean structured layout — feels like a services overview.",
      "role": "services",
      "defaultHeader": "here''s what we do.",
      "defaultDescription": "everything your nails have been missing.",
      "defaultCta": "see full menu"
    },
    {
      "layout_type": "Single full bleed image top two thirds of canvas. Bottom third is a clean solid brand-coloured panel containing offer details in contrasting text. Clear and considered.",
      "role": "offer",
      "defaultHeader": "a little something for new clients.",
      "defaultDescription": "because first times should feel special.",
      "defaultCta": "claim your offer"
    },
    {
      "layout_type": "Single full bleed image soft and slightly muted as background. Large testimonial quote centred on canvas in brand font, client first name small below. Text is the hero here.",
      "role": "social_proof",
      "defaultHeader": "don''t just take our word for it.",
      "defaultDescription": "our clients keep coming back for a reason.",
      "defaultCta": "book now"
    },
    {
      "layout_type": "Single full bleed image. Bold headline large bottom left over gradient overlay. CTA button prominent bottom right. Direct and confident final push.",
      "role": "cta",
      "defaultHeader": "ready when you are.",
      "defaultDescription": "slots are limited — don''t wait.",
      "defaultCta": "book your first appointment"
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}
Write 5 short social media posts for a new client welcome campaign targeting first-time bookers.
For each post return JSON with keys: header (max 8 words, all lowercase, punchy), description (max 15 words, supporting line), cta (max 5 words, action-driven).
Post 1 role = introduction (warm, confident brand introduction).
Post 2 role = services (clear, enticing service overview).
Post 3 role = offer (new client incentive, feels special not desperate).
Post 4 role = social_proof (testimonial or trust-building, genuine not cheesy).
Post 5 role = cta (direct booking push, urgency without panic).
Tone: friendly, direct, beauty industry savvy. Never corporate, never fluffy.
Return ONLY a JSON array of 5 objects, no markdown fences.'
) ON CONFLICT (id) DO NOTHING;
