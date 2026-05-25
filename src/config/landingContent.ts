import type { CampaignLayoutStyle } from "@/lib/campaignVisualWorld";

export const LANDING_SIGNUP_HREF = "/auth?signup=1";

export type LandingCreativeExample = {
  presetId: string;
  title: string;
  imageUrl?: string;
  layoutStyle?: CampaignLayoutStyle;
};

export const HERO = {
  headline: "Your brand. Ready to post.",
  subheadline:
    "Toggled creates scroll-stopping content for your beauty business in seconds — using your actual brand, photos and personality.",
  cta: "Join the beta — £8.99/month",
  creative: {
    presetId: "wedding_season",
    title: "bridal season",
    imageUrl: "/campaign-previews/wedding-season.png",
    layoutStyle: "split" as const,
  },
} as const;

export const HOW_IT_WORKS = {
  heading: "How it works",
  steps: [
    {
      title: "Tell us about your brand",
      description:
        "Share your website or upload your logo, colours and photos. Toggled figures out the rest.",
      image: "/landing/step-brand-dna.png",
      alt: "Brand DNA setup screen",
    },
    {
      title: "Pick what you need",
      description:
        "Choose a content recipe built for beauty businesses. Bridal season? Slow week? New service? There's one for that.",
      image: "/landing/step-recipes.png",
      alt: "Content recipe grid",
    },
    {
      title: "Generate, edit, post",
      description:
        "Get beautiful ready-to-post content in seconds. Edit anything, export everything.",
      image: "/landing/step-editor.png",
      alt: "Creative editor and export",
    },
  ],
} as const;

export const WHO_ITS_FOR = {
  copy: "You're brilliant at what you do. But showing up on Instagram every week? That's another job entirely. Toggled handles the content so you can focus on the clients.",
  creative: {
    presetId: "wedding_season",
    title: "bridal season",
    imageUrl: "/campaign-previews/wedding-season.png",
    layoutStyle: "split" as const,
  },
} as const;

/** Example generated creatives — varied layout styles for the gallery grid */
export const EXAMPLE_CREATIVES: LandingCreativeExample[] = [
  {
    presetId: "wedding_season",
    title: "Bridal Bookings",
    imageUrl: "/campaign-previews/wedding-season.png",
    layoutStyle: "split",
  },
  { presetId: "summer_glow", title: "Summer Starts Here" },
  { presetId: "spring_refresh", title: "Spring Refresh" },
  { presetId: "nail_art_showcase", title: "Show Off Your Work" },
  { presetId: "new_service_launch", title: "Launch Something New" },
  { presetId: "slow_week_filler", title: "Fill Empty Appointments" },
];

export const PRICING = {
  heading: "Start creating today",
  copy: "Beta access — £8.99/month. Join now and lock in early access pricing — yours to keep as long as you stay subscribed.",
  cta: "Start creating today",
} as const;

export const FOOTER = {
  tagline: "Made for beauty businesses",
} as const;
