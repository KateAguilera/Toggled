import type { CampaignDefinition, CampaignDefinitionCreative } from "@/config/campaignDefinitions";

export type CampaignOutcomeKey =
  | "fill_my_diary"
  | "get_new_clients"
  | "promote_service"
  | "educate_clients"
  | "seasonal_trends"
  | "build_my_brand";

export type CampaignOutcome = {
  key: CampaignOutcomeKey;
  label: string;
  helper: string;
};

export type CampaignPlanPreviewItem = {
  index: number;
  title: string;
  goal: string;
  format: string;
  suggestedDay: string;
  cta: string;
};

export const CAMPAIGN_OUTCOMES: CampaignOutcome[] = [
  {
    key: "fill_my_diary",
    label: "Fill my diary",
    helper: "Availability, cancellations, quiet weeks, and booking nudges.",
  },
  {
    key: "get_new_clients",
    label: "Get new clients",
    helper: "Intro packs, first appointments, referrals, and trust builders.",
  },
  {
    key: "promote_service",
    label: "Promote a service",
    helper: "BIAB, nail art, pedicures, launches, and premium services.",
  },
  {
    key: "educate_clients",
    label: "Educate clients",
    helper: "Aftercare, policy, prep, pricing, and value explainers.",
  },
  {
    key: "seasonal_trends",
    label: "Seasonal and trends",
    helper: "Timely moments, holidays, colour shifts, and trend-led ideas.",
  },
  {
    key: "build_my_brand",
    label: "Build my brand",
    helper: "Proof, reviews, studio vibe, personality, and positioning.",
  },
];

const GET_NEW_CLIENT_IDS = new Set([
  "new_client_welcome",
  "business_essentials",
  "rebook_existing_clients",
  "referral_word_of_mouth",
]);

const EDUCATION_IDS = new Set([
  "price_increase_announcement",
  "weekly_content_3",
  "weekly_content_4",
  "this_weeks_content",
]);

const BUILD_BRAND_IDS = new Set([
  "client_results_to_bookings",
  "nail_art_showcase",
  "portfolio_showcase",
  "become_more_premium",
  "quote_card_test",
  "before_after_test",
]);

function normalizeRole(role: string | null | undefined): string {
  return String(role ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleCase(value: string): string {
  const normalized = normalizeRole(value);
  if (!normalized) return "Campaign post";
  return normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getCampaignOutcome(definition: CampaignDefinition): CampaignOutcome {
  return CAMPAIGN_OUTCOMES.find((outcome) => outcome.key === getCampaignOutcomeKey(definition)) ?? CAMPAIGN_OUTCOMES[0]!;
}

export function getCampaignOutcomeKey(definition: CampaignDefinition): CampaignOutcomeKey {
  if (definition.category === "seasonal") return "seasonal_trends";
  if (definition.intent_key === "fill_empty_slots") return "fill_my_diary";
  if (definition.intent_key === "show_work") return "build_my_brand";
  if (GET_NEW_CLIENT_IDS.has(definition.id)) return "get_new_clients";
  if (EDUCATION_IDS.has(definition.id)) return "educate_clients";
  if (BUILD_BRAND_IDS.has(definition.id)) return "build_my_brand";
  if (definition.intent_key === "promote_service") return "promote_service";
  return "build_my_brand";
}

export function groupCampaignDefinitionsByOutcome(
  definitions: CampaignDefinition[],
): Record<CampaignOutcomeKey, CampaignDefinition[]> {
  const grouped = CAMPAIGN_OUTCOMES.reduce(
    (acc, outcome) => {
      acc[outcome.key] = [];
      return acc;
    },
    {} as Record<CampaignOutcomeKey, CampaignDefinition[]>,
  );

  for (const definition of definitions) {
    grouped[getCampaignOutcomeKey(definition)].push(definition);
  }

  for (const outcome of CAMPAIGN_OUTCOMES) {
    grouped[outcome.key].sort(
      (a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.title.localeCompare(b.title),
    );
  }

  return grouped;
}

export function formatCampaignCreativeFormat(creative: CampaignDefinitionCreative): string {
  const layoutType = creative.layout_type || creative.layoutId || "";
  const normalized = layoutType.toLowerCase();
  if (normalized.includes(":split") || normalized.includes("split")) return "Editorial split";
  if (normalized.includes(":type") || normalized.includes("type")) return "Typography post";
  if (normalized.includes(":grid") || normalized.includes("grid")) return "Moodboard grid";
  if (normalized.includes(":promo") || normalized.includes("promo")) return "Promo card";
  if (normalized.includes(":quote") || normalized.includes("quote")) return "Quote card";
  if (normalized.includes(":hero") || normalized.includes("hero") || normalized.includes("float")) return "Hero campaign";
  return "Single post";
}

export function buildCampaignPlanPreview(definition: CampaignDefinition): CampaignPlanPreviewItem[] {
  const suggestedDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (definition.creatives ?? []).map((creative, index) => {
    const role = normalizeRole(creative.role);
    const title = creative.defaultHeader?.trim() || titleCase(role) || `Post ${index + 1}`;
    const goal = creative.defaultDescription?.trim() || goalForRole(role, definition);
    return {
      index,
      title,
      goal,
      format: formatCampaignCreativeFormat(creative),
      suggestedDay: suggestedDays[index % suggestedDays.length] ?? `Post ${index + 1}`,
      cta: creative.defaultCta?.trim() || "Book now",
    };
  });
}

export function campaignWhyThisWorks(definition: CampaignDefinition): string {
  if (definition.best_for?.trim()) {
    return definition.best_for.trim();
  }
  if (definition.example_outcome?.trim()) {
    return definition.example_outcome.trim();
  }
  const direction = definition.creative_direction?.trim();
  if (direction) {
    return direction.split(/[.!?]\s+/)[0]?.trim() || direction;
  }
  return "This pack gives the campaign a clear sequence, so each post has a job before generation starts.";
}

function goalForRole(role: string, definition: CampaignDefinition): string {
  const lowered = role.toLowerCase();
  if (lowered.includes("slot") || lowered.includes("booking") || lowered.includes("nudge")) {
    return "Make the next booking action obvious.";
  }
  if (lowered.includes("proof") || lowered.includes("result") || lowered.includes("showcase")) {
    return "Show the work clients can picture on themselves.";
  }
  if (lowered.includes("education") || lowered.includes("value") || lowered.includes("prep")) {
    return "Answer a question before clients need to ask.";
  }
  if (lowered.includes("trend") || definition.category === "seasonal") {
    return "Connect the campaign to a timely client desire.";
  }
  if (lowered.includes("voucher") || lowered.includes("offer") || lowered.includes("payday")) {
    return "Make the offer clear without cheapening the brand.";
  }
  return definition.description || "Move the campaign toward a clear client action.";
}
