-- Create campaign_definitions table to store reusable campaign templates
CREATE TABLE public.campaign_definitions (
  id               text PRIMARY KEY, -- e.g. 'business_essentials'
  title            text NOT NULL,
  description      text NOT NULL,
  category         text NOT NULL CHECK (category IN ('seasonal', 'evergreen', 'promotional')),
  active_window    daterange,        -- NULL = always active
  priority         integer NOT NULL DEFAULT 0,
  creatives        jsonb NOT NULL,   -- array of creatives with layout/text defaults
  ai_prompt        text NOT NULL,    -- AI prompt template
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS and allow read-only access to authenticated users and service role
ALTER TABLE public.campaign_definitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY campaign_definitions_select
  ON public.campaign_definitions
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    OR auth.role() = 'service_role'
  );

-- Seed initial business_essentials row
INSERT INTO public.campaign_definitions (
  id,
  title,
  description,
  category,
  active_window,
  priority,
  creatives,
  ai_prompt
) VALUES (
  'business_essentials',
  'Business Essentials',
  'A versatile 3-post campaign that showcases your brand using your own website images.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "generic_single_image",
      "role": "teaser",
      "defaultHeader": "Welcome to Our World",
      "defaultDescription": "Discover what makes us different.",
      "defaultCta": "",
      "defaultContent": ""
    },
    {
      "layout_type": "generic_side_by_side",
      "role": "offer",
      "defaultHeader": "See What We Offer",
      "defaultDescription": "Quality you can trust, every time.",
      "defaultCta": "",
      "defaultContent": ""
    },
    {
      "layout_type": "generic_stacked",
      "role": "reminder",
      "defaultHeader": "Let''s Connect",
      "defaultDescription": "Follow us for more inspiration.",
      "defaultCta": "",
      "defaultContent": ""
    }
  ]'::jsonb,
  $AI_PROMPT$
You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}

Write 3 short social media posts for an Instagram campaign.
For each post return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line).
Post 1 role = hero (introduce the brand).
Post 2 role = offer (highlight a service or product).
Post 3 role = closer (call to action / engagement).

Return ONLY a JSON array of 3 objects.
$AI_PROMPT$
);
