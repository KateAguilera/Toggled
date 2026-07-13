import {
  isCampaignDefinitionActive,
  isCampaignDefinitionUpcoming,
  type CampaignDefinition,
} from "@/config/campaignDefinitions";
import {
  parseBookingPreferences,
  parseCampaignDefaults,
  parseProofPoints,
  parseServiceMenu,
  priorityServiceName,
  type BookingPreferences,
  type CampaignDefaults,
  type ProofPoint,
  type ServiceMenuItem,
} from "@/types/campaignMemory";

export type WeeklyIntentKey = "fill_empty_slots" | "promote_service" | "show_work" | "seasonal";

export type BusinessMemory = {
  bookingLink?: string | null;
  keyServices?: string[] | null;
  mostProfitableService?: string | null;
  quietPeriods?: string | null;
  bookingLeadTime?: string | null;
  currentOffer?: string | null;
  preferredContentGoal?: string | null;
  serviceMenu?: ServiceMenuItem[];
  proofPoints?: ProofPoint[];
  bookingPreferences?: BookingPreferences;
  campaignDefaults?: CampaignDefaults;
};

export const WEEKLY_INTENTS: Array<{
  key: WeeklyIntentKey;
  label: string;
  helper: string;
  fallbackPresetIds: string[];
}> = [
  {
    key: "fill_empty_slots",
    label: "Fill empty slots",
    helper: "Turn gaps into bookings",
    fallbackPresetIds: ["slow_week_filler", "last_minute_availability"],
  },
  {
    key: "promote_service",
    label: "Promote a service",
    helper: "Spotlight a treatment",
    fallbackPresetIds: ["new_service_launch", "best_sellers", "become_more_premium"],
  },
  {
    key: "show_work",
    label: "Show off recent work",
    helper: "Make your sets saveable",
    fallbackPresetIds: ["nail_art_showcase"],
  },
  {
    key: "seasonal",
    label: "Seasonal idea",
    helper: "Use what matters now",
    fallbackPresetIds: [],
  },
];

const SEASONAL_TITLE_BY_MONTH: Readonly<Record<number, string>> = {
  0: "Fresh Start",
  1: "Bridal Bookings",
  2: "Spring Refresh",
  3: "Spring Refresh",
  4: "Bridal Bookings",
  5: "Summer Starts Here",
  6: "Summer Starts Here",
  7: "September Reset",
  8: "September Reset",
  9: "Autumn Mood",
  10: "Gift Season",
  11: "Christmas Bookings",
} as const;

function normalizeTitle(title: string): string {
  return title.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function getMonthlySeasonalTitle(now = new Date()): string {
  return SEASONAL_TITLE_BY_MONTH[now.getMonth()] ?? "Fresh Start";
}

export function getMonthlySeasonalDefinition(
  definitions: CampaignDefinition[],
  now = new Date(),
): CampaignDefinition | null {
  const monthlyTitle = normalizeTitle(getMonthlySeasonalTitle(now));
  return definitions.find((definition) => normalizeTitle(definition.title).includes(monthlyTitle)) ?? null;
}

export function getBusinessMemoryFromSettings(settings: Record<string, unknown> | null): BusinessMemory {
  const keyServicesRaw = settings?.key_services;
  const keyServices = Array.isArray(keyServicesRaw)
    ? keyServicesRaw.filter((service): service is string => typeof service === "string" && service.trim().length > 0)
    : [];
  const serviceMenu = parseServiceMenu(
    settings?.service_menu,
    keyServices,
    typeof settings?.most_profitable_service === "string" ? settings.most_profitable_service : "",
  );
  const bookingPreferences = parseBookingPreferences(settings?.booking_preferences, {
    booking_link: typeof settings?.booking_link === "string" ? settings.booking_link : "",
    lead_time: typeof settings?.booking_lead_time === "string" ? settings.booking_lead_time : "",
    quiet_periods: typeof settings?.quiet_periods === "string" ? settings.quiet_periods : "",
  });
  const campaignDefaults = parseCampaignDefaults(settings?.campaign_defaults, {
    current_offer: typeof settings?.current_offer === "string" ? settings.current_offer : "",
    preferred_goal: typeof settings?.preferred_content_goal === "string" ? settings.preferred_content_goal : "",
  });
  const proofPoints = parseProofPoints(settings?.proof_points);
  const priorityService = priorityServiceName(serviceMenu);

  return {
    bookingLink: bookingPreferences.booking_link || null,
    keyServices: serviceMenu.length ? serviceMenu.map((service) => service.name) : keyServices,
    mostProfitableService:
      priorityService || (typeof settings?.most_profitable_service === "string" ? settings.most_profitable_service : null),
    quietPeriods: bookingPreferences.quiet_periods || null,
    bookingLeadTime: bookingPreferences.lead_time || null,
    currentOffer: campaignDefaults.current_offer || null,
    preferredContentGoal: campaignDefaults.preferred_goal || null,
    serviceMenu,
    proofPoints,
    bookingPreferences,
    campaignDefaults,
  };
}

function hasMemoryText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function scoreCampaignDefinition(
  definition: CampaignDefinition,
  options: {
    intent?: WeeklyIntentKey | null;
    businessMemory?: BusinessMemory | null;
    now?: Date;
  } = {},
): number {
  const now = options.now ?? new Date();
  const memory = options.businessMemory;
  let score = definition.priority ?? 0;
  const isSeasonal = definition.category === "seasonal";
  const isMonthlySeasonal = normalizeTitle(definition.title).includes(normalizeTitle(getMonthlySeasonalTitle(now)));
  const hasDateWindow = Boolean(definition.active_window);
  const isActiveWindow = isCampaignDefinitionActive(definition.active_window, now);

  if (isCampaignDefinitionUpcoming(definition.active_window, now)) return -1000;
  if (!isSeasonal && isActiveWindow) score += 30;
  if (isSeasonal && isMonthlySeasonal) score += 70;
  else if (isSeasonal && hasDateWindow && isActiveWindow) score += 35;
  else if (isSeasonal) score -= 40;
  if (options.intent && definition.intent_key === options.intent) score += 60;

  const preferredGoal = memory?.preferredContentGoal?.toLowerCase() ?? "";
  if (preferredGoal.includes("booking") && definition.intent_key === "fill_empty_slots") score += 22;
  if (preferredGoal.includes("awareness") && definition.intent_key === "show_work") score += 12;
  if (preferredGoal.includes("premium") && definition.id === "become_more_premium") score += 20;
  if (hasMemoryText(memory?.quietPeriods) && definition.intent_key === "fill_empty_slots") score += 18;
  if (hasMemoryText(memory?.mostProfitableService) && definition.intent_key === "promote_service") score += 14;
  if (hasMemoryText(memory?.currentOffer) && definition.intent_key === "promote_service") score += 10;
  const serviceTags = memory?.serviceMenu?.flatMap((service) => service.seasonal_tags ?? []) ?? [];
  if (serviceTags.some((tag) => tag.toLowerCase().includes("payday")) && definition.id === "payday_booking_push") score += 16;
  if (serviceTags.some((tag) => tag.toLowerCase().includes("holiday")) && definition.id === "pre_holiday_appointments") score += 18;
  if ((memory?.proofPoints?.length ?? 0) > 0 && definition.intent_key === "show_work") score += 16;

  return score;
}

export function pickDefinitionForIntent(
  definitions: CampaignDefinition[],
  intent: WeeklyIntentKey,
  businessMemory: BusinessMemory | null,
  now = new Date(),
): CampaignDefinition | null {
  if (intent === "seasonal") {
    return (
      getMonthlySeasonalDefinition(definitions, now) ??
      definitions
        .filter(
          (definition) =>
            definition.category === "seasonal" &&
            !isCampaignDefinitionUpcoming(definition.active_window, now),
        )
        .sort((a, b) => scoreCampaignDefinition(b, { intent, businessMemory, now }) - scoreCampaignDefinition(a, { intent, businessMemory, now }))[0] ??
      null
    );
  }

  const direct = definitions
    .filter(
      (definition) =>
        definition.intent_key === intent &&
        !isCampaignDefinitionUpcoming(definition.active_window, now),
    )
    .sort((a, b) => scoreCampaignDefinition(b, { intent, businessMemory, now }) - scoreCampaignDefinition(a, { intent, businessMemory, now }))[0];
  if (direct) return direct;

  const fallbackIds = WEEKLY_INTENTS.find((item) => item.key === intent)?.fallbackPresetIds ?? [];
  return (
    fallbackIds
      .map((id) => definitions.find((definition) => definition.id === id) ?? null)
      .find((definition): definition is CampaignDefinition => {
        return Boolean(definition) && !isCampaignDefinitionUpcoming(definition.active_window, now);
      }) ?? null
  );
}

export function pickPrimaryWeeklyDefinition(
  definitions: CampaignDefinition[],
  businessMemory: BusinessMemory | null,
  now = new Date(),
): CampaignDefinition | null {
  const bookingFirst = pickDefinitionForIntent(definitions, "fill_empty_slots", businessMemory, now);
  const monthly = getMonthlySeasonalDefinition(definitions, now);
  const candidates = [bookingFirst, monthly, ...definitions].filter(
    (definition): definition is CampaignDefinition =>
      Boolean(definition) && !isCampaignDefinitionUpcoming(definition.active_window, now),
  );
  return (
    candidates.sort(
      (a, b) =>
        scoreCampaignDefinition(b, { businessMemory, now }) -
        scoreCampaignDefinition(a, { businessMemory, now }),
    )[0] ?? null
  );
}

export function getRecommendationReason(
  definition: CampaignDefinition | null,
  businessMemory: BusinessMemory | null,
  now = new Date(),
): string {
  if (!definition) return "Start with the campaign that best matches what you need this week.";
  if (definition.intent_key === "fill_empty_slots" && hasMemoryText(businessMemory?.quietPeriods)) {
    return `Good for filling ${businessMemory!.quietPeriods!.trim()}.`;
  }
  if (definition.intent_key === "promote_service" && hasMemoryText(businessMemory?.mostProfitableService)) {
    return `A smart push for ${businessMemory!.mostProfitableService!.trim()}.`;
  }
  if (definition.id === "client_results_to_bookings" && businessMemory?.proofPoints?.[0]) {
    return `Use your saved proof: ${businessMemory.proofPoints[0].title || businessMemory.proofPoints[0].result}.`;
  }
  if (definition.intent_key === "promote_service" && hasMemoryText(businessMemory?.currentOffer)) {
    return `Use your current offer: ${businessMemory!.currentOffer!.trim()}.`;
  }
  if (definition.category === "seasonal") {
    const isMonthlySeasonal = normalizeTitle(definition.title).includes(normalizeTitle(getMonthlySeasonalTitle(now)));
    return isMonthlySeasonal
      ? `Timed for ${getMonthlySeasonalTitle(now).toLowerCase()} and what clients are thinking about now.`
      : definition.best_for?.trim() || definition.description || "A seasonal campaign for the right calendar moment.";
  }
  return definition.best_for?.trim() || definition.description || "A focused campaign Toggled can tailor to your brand.";
}

export function getRecommendationTags(
  definition: CampaignDefinition | null,
  businessMemory: BusinessMemory | null,
  now = new Date(),
): string[] {
  const tags: string[] = [];
  if (definition?.intent_label) tags.push(definition.intent_label);
  else if (definition?.intent_key === "fill_empty_slots") tags.push("fill slots");
  else if (definition?.category === "seasonal") tags.push("seasonal");

  if (definition?.category === "seasonal") tags.push(getMonthlySeasonalTitle(now));
  if (hasMemoryText(businessMemory?.quietPeriods)) tags.push("quiet slots");
  if (hasMemoryText(businessMemory?.bookingLink)) tags.push("booking link ready");
  if (businessMemory?.keyServices?.[0]) tags.push(businessMemory.keyServices[0]);
  return Array.from(new Set(tags)).slice(0, 4);
}
