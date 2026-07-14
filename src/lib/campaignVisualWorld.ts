/** Gradient / phone colours for campaign cards (from toggled-campaigns design). */

import { relativeLuminance } from "@/lib/colorContrast";

export type CampaignVisualWorld = {
  cardVisualBg: string;
  phoneOuter: string;
  pHeadBg: string;
  pAvBg: string;
  handleColor: string;
  pImgBg: string;
  dotColor: string;
  pTextColor: string;
  /** `dark` uses darker overlay on card-name for legibility */
  cardNameTone: "light" | "dark";
};

const WORLDS: CampaignVisualWorld[] = [
  {
    cardVisualBg: "linear-gradient(160deg,#f5c88a,#e8a855)",
    phoneOuter: "#575464",
    pHeadBg: "#f0edea",
    pAvBg: "#e0d0c0",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#f5c88a,#f0b870)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#f5f0ec,#e8ddd4)",
    phoneOuter: "#575464",
    pHeadBg: "#f5f0ec",
    pAvBg: "#e0d4c8",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#f0e8de,#e5d8cc)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#3a3550,#252235)",
    phoneOuter: "#575464",
    pHeadBg: "#252235",
    pAvBg: "#3a3550",
    handleColor: "#c8f53c",
    pImgBg: "linear-gradient(135deg,#3a3550,#252235)",
    dotColor: "#c8f53c",
    pTextColor: "#c8f53c",
    cardNameTone: "light",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#f5f0e0,#e8dfc0)",
    phoneOuter: "#575464",
    pHeadBg: "#f5f2e8",
    pAvBg: "#e0d8b8",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#f0e8c0,#e8dda0)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#DDDCDD,#CAC8CE)",
    phoneOuter: "#575464",
    pHeadBg: "#DDDCDD",
    pAvBg: "#C8C6CC",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#D4D3D6,#C8C6CC)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#575464,#3a3848)",
    phoneOuter: "#575464",
    pHeadBg: "#575464",
    pAvBg: "#3a3848",
    handleColor: "#DDDCDD",
    pImgBg: "linear-gradient(135deg,#575464,#3a3848)",
    dotColor: "#c8f53c",
    pTextColor: "#DDDCDD",
    cardNameTone: "light",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#3a1510,#1a0d08)",
    phoneOuter: "#575464",
    pHeadBg: "#1a1210",
    pAvBg: "#2a1a10",
    handleColor: "#c5402a",
    pImgBg: "linear-gradient(135deg,#3a1510,#1a0d08)",
    dotColor: "#c5402a",
    pTextColor: "#c5402a",
    cardNameTone: "light",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#A6A3B1,#8a8798)",
    phoneOuter: "#575464",
    pHeadBg: "#A6A3B1",
    pAvBg: "#8a8798",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#A6A3B1,#8a8798)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
  {
    cardVisualBg: "linear-gradient(160deg,#e8f0e0,#d8e8c8)",
    phoneOuter: "#575464",
    pHeadBg: "#e8f0e0",
    pAvBg: "#d8e8c8",
    handleColor: "#575464",
    pImgBg: "linear-gradient(135deg,#e8f0e0,#d0e0b8)",
    dotColor: "#c8f53c",
    pTextColor: "#575464",
    cardNameTone: "dark",
  },
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function matchKeyword(text: string, keywords: string[]): boolean {
  return keywords.some((k) => text.includes(k));
}

/** Per-recipe solid card backgrounds (preset id → hex). */
const RECIPE_CARD_BACKGROUNDS: Record<string, string> = {
  wedding_season: "#F5F0E8",
  summer_glow: "#B8D4E3",
  christmas_glam: "#8B2635",
  christmas_gift_voucher_push: "#8B2635",
  halloween: "#C45E2A",
  spring_refresh: "#D4E8D0",
  black_friday: "#2A1A0E",
  autumn_transition: "#C4845A",
  autumn_colour_refresh: "#C4845A",
  back_to_school: "#D4C4B0",
  new_year_reset: "#B0C4D4",
  new_service_launch: "#E8C84A",
  nail_art_showcase: "#C4785A",
  client_results_to_bookings: "#C4785A",
  slow_week_filler: "#4A7C8B",
  payday_booking_push: "#B88A3A",
  price_increase_announcement: "#575464",
  pre_holiday_appointments: "#B8D4E3",
  new_client_welcome: "#D4829A",
  business_essentials: "#2E4A6B",
};

function cardNameToneForBackground(hex: string): "light" | "dark" {
  const lum = relativeLuminance(hex);
  if (lum === null) return "dark";
  return lum > 0.45 ? "dark" : "light";
}

function resolveRecipeCardBackground(presetId: string | null, title: string): string | null {
  const slug = (presetId ?? "").toLowerCase().trim();
  if (slug && RECIPE_CARD_BACKGROUNDS[slug]) {
    return RECIPE_CARD_BACKGROUNDS[slug]!;
  }

  const hay = `${slug} ${title.toLowerCase().trim()}`;

  if (matchKeyword(hay, ["christmas", "xmas", "festive", "holiday"])) return RECIPE_CARD_BACKGROUNDS.christmas_glam!;
  if (matchKeyword(hay, ["halloween", "spooky"])) return RECIPE_CARD_BACKGROUNDS.halloween!;
  if (matchKeyword(hay, ["gift season", "black friday", "gifting"])) return RECIPE_CARD_BACKGROUNDS.black_friday!;
  if (matchKeyword(hay, ["summer"])) return RECIPE_CARD_BACKGROUNDS.summer_glow!;
  if (matchKeyword(hay, ["wedding", "bridal"])) return RECIPE_CARD_BACKGROUNDS.wedding_season!;
  if (matchKeyword(hay, ["spring"])) return RECIPE_CARD_BACKGROUNDS.spring_refresh!;
  if (matchKeyword(hay, ["autumn", "fall"])) return RECIPE_CARD_BACKGROUNDS.autumn_transition!;
  if (matchKeyword(hay, ["september", "back to school"])) return RECIPE_CARD_BACKGROUNDS.back_to_school!;
  if (matchKeyword(hay, ["fresh start", "new year"])) return RECIPE_CARD_BACKGROUNDS.new_year_reset!;
  if (matchKeyword(hay, ["launch"])) return RECIPE_CARD_BACKGROUNDS.new_service_launch!;
  if (matchKeyword(hay, ["showcase", "show off", "portfolio"])) return RECIPE_CARD_BACKGROUNDS.nail_art_showcase!;
  if (matchKeyword(hay, ["empty", "filler", "slow", "appointment"])) return RECIPE_CARD_BACKGROUNDS.slow_week_filler!;
  if (matchKeyword(hay, ["new client", "glow up", "welcome"])) return RECIPE_CARD_BACKGROUNDS.new_client_welcome!;
  if (matchKeyword(hay, ["build your brand", "build", "brand"])) return RECIPE_CARD_BACKGROUNDS.business_essentials!;

  return null;
}

const PRESET_WORLD: Record<string, number> = {
  // Evergreen — dark purple/navy (on-brand)
  business_essentials:      2,
  new_client_welcome:       5,
  slow_week_filler:         5,
  payday_booking_push:      0,
  price_increase_announcement: 4,
  client_results_to_bookings: 5,
  pre_holiday_appointments: 0,
  autumn_colour_refresh:    3,
  nail_art_showcase:        2,
  new_service_launch:       2,
  christmas_gift_voucher_push: 6,

  // Seasonal — warm and earthy
  spring_refresh:           8,
  summer_glow:              0,
  wedding_season:           1,
  back_to_school:           3,
  autumn_transition:        3,
  halloween:                6,
  black_friday:             3,
  christmas_glam:           6,
  new_year_reset:           1,

  // Coming soon stubs — muted
  rebook_existing_clients:  4,
  this_weeks_content:       7,
  best_sellers:             4,
  last_minute_availability: 7,
  trend_pack:               4,
  become_more_premium:      7,

  // Legacy entries retained for safety (no longer active recipes)
  festival_nights:          2,
  graduation_prom:          3,
  portfolio_showcase:       5,
  christmas_festive:        6,
  referral_word_of_mouth:   7,
};

const CF = "https://d3p3fw3rutb1if.cloudfront.net/photos";

const CAMPAIGN_PREVIEW_IMAGES: Record<string, string> = {
  summer_glow:            `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  christmas_glam:         `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  christmas_gift_voucher_push: `${CF}/432e80ac-f608-42cb-9f7f-37781ad79d85`,
  christmas_festive:      `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  graduation_prom:        `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  business_essentials:    `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  wedding_season:         "/campaign-previews/wedding-season.png",
  autumn_transition:      `${CF}/0c15b49f-3eff-4b26-9897-a409c982df19`,
  autumn_colour_refresh:  `${CF}/0c15b49f-3eff-4b26-9897-a409c982df19`,
  spring_refresh:         `${CF}/0c15b49f-3eff-4b26-9897-a409c982df19`,
  back_to_school:         `${CF}/02df7b8d-3c97-4037-ace7-fc2b614d6bb3`,
  new_year_reset:         `${CF}/02df7b8d-3c97-4037-ace7-fc2b614d6bb3`,
  nail_art_showcase:      `${CF}/ac43593e-b455-4c10-9596-2d98fd7c6d59`,
  client_results_to_bookings: `${CF}/ac43593e-b455-4c10-9596-2d98fd7c6d59`,
  portfolio_showcase:     `${CF}/ac43593e-b455-4c10-9596-2d98fd7c6d59`,
  new_service_launch:     `${CF}/432e80ac-f608-42cb-9f7f-37781ad79d85`,
  payday_booking_push:    `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  price_increase_announcement: `${CF}/432e80ac-f608-42cb-9f7f-37781ad79d85`,
  pre_holiday_appointments: `${CF}/8577659d-88cf-4cbe-95fa-0102bf14ecd2`,
  new_client_welcome:     `${CF}/432e80ac-f608-42cb-9f7f-37781ad79d85`,
  black_friday:           `${CF}/432e80ac-f608-42cb-9f7f-37781ad79d85`,
  halloween:              `${CF}/bc718af3-65e2-4ea9-9d10-236011de1905`,
  slow_week_filler:       `${CF}/bc718af3-65e2-4ea9-9d10-236011de1905`,
  referral_word_of_mouth: `${CF}/bc718af3-65e2-4ea9-9d10-236011de1905`,
  festival_nights:        `${CF}/bc718af3-65e2-4ea9-9d10-236011de1905`,
};

/**
 * Returns a campaign-relevant example image URL for phone mockup previews.
 * Uses the same CloudFront demo images shown in the admin Toggled layouts tab.
 * Returns null for genuinely unknown campaigns so the card falls back to its gradient.
 */
export function getPreviewImageForCampaign(
  presetId: string | null,
  title: string,
): string | null {
  const slug = (presetId ?? "").toLowerCase().trim();
  if (slug && CAMPAIGN_PREVIEW_IMAGES[slug]) return CAMPAIGN_PREVIEW_IMAGES[slug]!;
  // keyword fallback for custom or unknown campaigns
  const t = title.toLowerCase();
  if (t.includes("summer") || t.includes("glow")) return CAMPAIGN_PREVIEW_IMAGES["summer_glow"]!;
  if (t.includes("christmas") || t.includes("festive") || t.includes("xmas")) return CAMPAIGN_PREVIEW_IMAGES["christmas_glam"]!;
  if (t.includes("wedding") || t.includes("bridal")) return CAMPAIGN_PREVIEW_IMAGES["wedding_season"]!;
  if (t.includes("editorial") || t.includes("split") || t.includes("autumn") || t.includes("spring")) return CAMPAIGN_PREVIEW_IMAGES["wedding_season"]!;
  if (t.includes("promo") || t.includes("launch") || t.includes("new client") || t.includes("welcome")) return CAMPAIGN_PREVIEW_IMAGES["new_service_launch"]!;
  if (t.includes("art") || t.includes("showcase") || t.includes("portfolio") || t.includes("moodboard")) return CAMPAIGN_PREVIEW_IMAGES["nail_art_showcase"]!;
  if (t.includes("quote") || t.includes("slow") || t.includes("filler") || t.includes("referral") || t.includes("halloween")) return CAMPAIGN_PREVIEW_IMAGES["halloween"]!;
  return null;
}

export type CampaignLayoutStyle = "hero" | "split" | "grid" | "promo" | "quote" | "type";

const CAMPAIGN_LAYOUT_STYLE: Record<string, CampaignLayoutStyle> = {
  summer_glow:            "hero",
  christmas_glam:         "hero",
  christmas_gift_voucher_push: "promo",
  christmas_festive:      "hero",
  graduation_prom:        "hero",
  festival_nights:        "hero",
  wedding_season:         "split",
  spring_refresh:         "split",
  autumn_transition:      "split",
  autumn_colour_refresh:  "grid",
  nail_art_showcase:      "grid",
  client_results_to_bookings: "grid",
  portfolio_showcase:     "grid",
  new_service_launch:     "promo",
  payday_booking_push:    "promo",
  price_increase_announcement: "type",
  pre_holiday_appointments: "grid",
  new_client_welcome:     "promo",
  black_friday:           "promo",
  referral_word_of_mouth: "quote",
  slow_week_filler:       "quote",
  halloween:              "quote",
  new_year_reset:         "type",
  back_to_school:         "type",
  business_essentials:    "type",
};

/**
 * Returns the phone mockup layout style for a campaign — determines which
 * visual structure is rendered inside the card's phone screen.
 */
export function getLayoutStyleForCampaign(
  presetId: string | null,
  title: string,
): CampaignLayoutStyle {
  const slug = (presetId ?? "").toLowerCase().trim();
  if (slug && CAMPAIGN_LAYOUT_STYLE[slug]) return CAMPAIGN_LAYOUT_STYLE[slug]!;
  const t = title.toLowerCase();
  if (t.includes("split") || t.includes("editorial") || t.includes("wedding") || t.includes("bridal") || t.includes("spring")) return "split";
  if (t.includes("grid") || t.includes("showcase") || t.includes("portfolio") || t.includes("moodboard")) return "grid";
  if (t.includes("promo") || t.includes("launch") || t.includes("offer") || t.includes("welcome")) return "promo";
  if (t.includes("quote") || t.includes("referral") || t.includes("slow") || t.includes("filler")) return "quote";
  if (t.includes("minimal") || t.includes("back to school") || t.includes("reset")) return "type";
  return "hero";
}

function resolvePhoneMockupWorld(presetId: string | null, title: string): CampaignVisualWorld {
  const slug = (presetId ?? "").toLowerCase().trim();
  if (slug && PRESET_WORLD[slug] !== undefined) {
    return WORLDS[PRESET_WORLD[slug]!]!;
  }

  const t = title.toLowerCase().trim();
  const hay = `${slug} ${t}`;

  if (matchKeyword(hay, ["christmas", "xmas", "festive", "holiday"])) return WORLDS[6];
  if (matchKeyword(hay, ["halloween", "spooky"])) return WORLDS[5];
  if (matchKeyword(hay, ["valentine", "valentines", "love"])) return WORLDS[2];
  if (matchKeyword(hay, ["festival", "summer", "glow"])) return WORLDS[2];
  if (matchKeyword(hay, ["wedding", "bridal"])) return WORLDS[1];
  if (matchKeyword(hay, ["grad", "prom", "school"])) return WORLDS[3];
  if (matchKeyword(hay, ["referral", "friend", "tell"])) return WORLDS[7];
  if (matchKeyword(hay, ["portfolio", "showcase", "work"])) return WORLDS[5];
  if (matchKeyword(hay, ["new client", "welcome", "onboard"])) return WORLDS[4];
  if (matchKeyword(hay, ["book", "filler", "slow"])) return WORLDS[0];
  if (matchKeyword(hay, ["spring"])) return WORLDS[1];

  const key = slug || t || "default";
  return WORLDS[hashString(key) % WORLDS.length];
}

/**
 * Resolve a colour world from preset id and/or campaign title.
 * Card backdrop uses per-recipe solid hex when mapped; phone mockup keeps gradient worlds.
 */
export function resolveVisualWorld(presetId: string | null, title: string): CampaignVisualWorld {
  const world = resolvePhoneMockupWorld(presetId, title);
  const cardBg = resolveRecipeCardBackground(presetId, title);
  if (!cardBg) return world;

  return {
    ...world,
    cardVisualBg: cardBg,
    cardNameTone: cardNameToneForBackground(cardBg),
  };
}
