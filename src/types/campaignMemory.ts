export type ServiceMenuItem = {
  name: string;
  category?: string;
  price_from?: string;
  duration?: string;
  description?: string;
  priority?: boolean;
  best_for?: string;
  seasonal_tags?: string[];
};

export type ProofPoint = {
  title: string;
  result: string;
  service?: string;
  notes?: string;
};

export type BookingPreferences = {
  booking_link?: string;
  default_cta?: string;
  lead_time?: string;
  quiet_periods?: string;
  preferred_booking_method?: string;
};

export type CampaignDefaults = {
  preferred_goal?: string;
  current_offer?: string;
  offer_terms?: string;
  offer_expiry?: string;
  must_mention?: string[];
  avoid_phrases?: string[];
};

export type CampaignMemory = {
  service_menu: ServiceMenuItem[];
  proof_points: ProofPoint[];
  booking_preferences: BookingPreferences;
  campaign_defaults: CampaignDefaults;
};

export type CampaignMemoryStatus = "needs_basics" | "ready_for_radar" | "strong_memory";

export type BrandMemoryIdentity = {
  businessName?: string | null;
  toneOfVoice?: string | null;
  brandVibe?: string | null;
  primaryColour?: string | null;
  secondaryColour?: string | null;
  fontFamily?: string | null;
  logoUrl?: string | null;
};

export type CampaignMemorySignal = {
  key: string;
  label: string;
  value: string;
  complete: boolean;
  helper: string;
};

function asObject(value: unknown): Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(asString).filter(Boolean);
}

export function splitMemoryList(value: string): string[] {
  return value
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseServiceMenu(raw: unknown, fallbackServices: string[] = [], priorityService = ""): ServiceMenuItem[] {
  const parsed = Array.isArray(raw)
    ? raw.map((item): ServiceMenuItem | null => {
        const object = asObject(item);
        const name = asString(object.name);
        if (!name) return null;
        return {
          name,
          category: asString(object.category) || undefined,
          price_from: asString(object.price_from) || undefined,
          duration: asString(object.duration) || undefined,
          description: asString(object.description) || undefined,
          priority: Boolean(object.priority),
          best_for: asString(object.best_for) || undefined,
          seasonal_tags: asStringArray(object.seasonal_tags),
        };
      }).filter((item): item is ServiceMenuItem => item != null)
    : [];

  if (parsed.length > 0) return parsed;
  return fallbackServices.map((name) => ({
    name,
    priority: priorityService ? name.toLowerCase() === priorityService.toLowerCase() : false,
    seasonal_tags: [],
  }));
}

export function parseProofPoints(raw: unknown): ProofPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item): ProofPoint | null => {
    const object = asObject(item);
    const title = asString(object.title);
    const result = asString(object.result);
    if (!title && !result) return null;
    return {
      title: title || result,
      result: result || title,
      service: asString(object.service) || undefined,
      notes: asString(object.notes) || undefined,
    };
  }).filter((item): item is ProofPoint => item != null);
}

export function parseBookingPreferences(raw: unknown, fallback: BookingPreferences = {}): BookingPreferences {
  const object = asObject(raw);
  return {
    booking_link: asString(object.booking_link) || fallback.booking_link || "",
    default_cta: asString(object.default_cta) || fallback.default_cta || "",
    lead_time: asString(object.lead_time) || fallback.lead_time || "",
    quiet_periods: asString(object.quiet_periods) || fallback.quiet_periods || "",
    preferred_booking_method: asString(object.preferred_booking_method) || fallback.preferred_booking_method || "",
  };
}

export function parseCampaignDefaults(raw: unknown, fallback: CampaignDefaults = {}): CampaignDefaults {
  const object = asObject(raw);
  return {
    preferred_goal: asString(object.preferred_goal) || fallback.preferred_goal || "",
    current_offer: asString(object.current_offer) || fallback.current_offer || "",
    offer_terms: asString(object.offer_terms) || fallback.offer_terms || "",
    offer_expiry: asString(object.offer_expiry) || fallback.offer_expiry || "",
    must_mention: asStringArray(object.must_mention).length ? asStringArray(object.must_mention) : fallback.must_mention ?? [],
    avoid_phrases: asStringArray(object.avoid_phrases).length ? asStringArray(object.avoid_phrases) : fallback.avoid_phrases ?? [],
  };
}

export function sanitizeServiceMenu(services: ServiceMenuItem[]): ServiceMenuItem[] {
  return services
    .map((service) => ({
      name: asString(service.name),
      category: asString(service.category) || undefined,
      price_from: asString(service.price_from) || undefined,
      duration: asString(service.duration) || undefined,
      description: asString(service.description) || undefined,
      priority: Boolean(service.priority),
      best_for: asString(service.best_for) || undefined,
      seasonal_tags: asStringArray(service.seasonal_tags),
    }))
    .filter((service) => service.name);
}

export function sanitizeProofPoints(points: ProofPoint[]): ProofPoint[] {
  return points
    .map((point) => ({
      title: asString(point.title),
      result: asString(point.result),
      service: asString(point.service) || undefined,
      notes: asString(point.notes) || undefined,
    }))
    .filter((point) => point.title || point.result);
}

export function priorityServiceName(services: ServiceMenuItem[]): string {
  return services.find((service) => service.priority)?.name || services[0]?.name || "";
}

export function deriveFlatMemory(memory: CampaignMemory) {
  const services = sanitizeServiceMenu(memory.service_menu);
  const priority = priorityServiceName(services);
  return {
    booking_link: memory.booking_preferences.booking_link?.trim() || null,
    key_services: services.map((service) => service.name),
    most_profitable_service: priority || null,
    quiet_periods: memory.booking_preferences.quiet_periods?.trim() || null,
    booking_lead_time: memory.booking_preferences.lead_time?.trim() || null,
    current_offer: memory.campaign_defaults.current_offer?.trim() || null,
    preferred_content_goal: memory.campaign_defaults.preferred_goal?.trim() || null,
  };
}

export function campaignMemoryStatus(memory: CampaignMemory): CampaignMemoryStatus {
  const hasBooking = Boolean(memory.booking_preferences.booking_link?.trim() || memory.booking_preferences.preferred_booking_method?.trim());
  const hasServices = sanitizeServiceMenu(memory.service_menu).length > 0;
  const hasPriority = Boolean(priorityServiceName(memory.service_menu));
  const hasProofOrOffer = sanitizeProofPoints(memory.proof_points).length > 0 || Boolean(memory.campaign_defaults.current_offer?.trim());
  const hasRules = Boolean(memory.campaign_defaults.must_mention?.length || memory.campaign_defaults.avoid_phrases?.length);
  if (hasBooking && hasServices && hasPriority && hasProofOrOffer && hasRules) return "strong_memory";
  if (hasBooking && hasServices && hasPriority) return "ready_for_radar";
  return "needs_basics";
}

export function memoryStatusCopy(status: CampaignMemoryStatus): { label: string; helper: string } {
  if (status === "strong_memory") return { label: "Strong memory", helper: "Radar has services, proof, offers, and content rules to work from." };
  if (status === "ready_for_radar") return { label: "Ready for Radar", helper: "Radar can use your services and booking preferences." };
  return { label: "Needs basics", helper: "Add services and booking details for sharper Radar." };
}

function joinDistinct(values: Array<string | null | undefined>, fallback = ""): string {
  const seen = new Set<string>();
  const items = values
    .map((value) => asString(value))
    .filter((value) => {
      const key = value.toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return items.length ? items.join(", ") : fallback;
}

function serviceDisplay(service: ServiceMenuItem): string {
  return [
    service.name,
    service.price_from ? `from ${service.price_from}` : "",
    service.best_for ? `best for ${service.best_for}` : "",
  ].filter(Boolean).join(" - ");
}

export function campaignMemorySignals(
  memory: CampaignMemory,
  identity: BrandMemoryIdentity = {},
): CampaignMemorySignal[] {
  const services = sanitizeServiceMenu(memory.service_menu);
  const proof = sanitizeProofPoints(memory.proof_points);
  const booking = memory.booking_preferences;
  const defaults = memory.campaign_defaults;
  const tone = joinDistinct([identity.toneOfVoice, defaults.preferred_goal], "");
  const colours = joinDistinct([identity.primaryColour, identity.secondaryColour], "");

  return [
    {
      key: "services",
      label: "Services / prices",
      value: services.length
        ? services.slice(0, 3).map(serviceDisplay).join("; ")
        : "Add the treatments you want Toggled to sell.",
      complete: services.length > 0,
      helper: "Used for offer details, education posts, and booking prompts.",
    },
    {
      key: "booking",
      label: "Booking details",
      value: joinDistinct([booking.default_cta, booking.booking_link, booking.preferred_booking_method], "Add how clients should book."),
      complete: Boolean(booking.booking_link?.trim() || booking.default_cta?.trim() || booking.preferred_booking_method?.trim()),
      helper: "Used in captions and CTAs.",
    },
    {
      key: "tone",
      label: "Tone of voice",
      value: tone || "Choose a voice so captions sound like you.",
      complete: Boolean(tone),
      helper: "Used for caption wording and confidence level.",
    },
    {
      key: "vibe",
      label: "Brand vibe",
      value: joinDistinct([identity.brandVibe, identity.fontFamily, colours], "Add colours, fonts, and a visual vibe."),
      complete: Boolean(identity.brandVibe?.trim() || identity.primaryColour?.trim() || identity.secondaryColour?.trim()),
      helper: "Used for generated creative styling.",
    },
    {
      key: "proof",
      label: "Proof points",
      value: proof.length
        ? proof.slice(0, 2).map((point) => point.result || point.title).join("; ")
        : "Add results, reviews, or transformations.",
      complete: proof.length > 0,
      helper: "Used for trust-building posts.",
    },
    {
      key: "cta",
      label: "Default CTA",
      value: booking.default_cta?.trim() || defaults.current_offer?.trim() || "Add your usual call to action.",
      complete: Boolean(booking.default_cta?.trim() || defaults.current_offer?.trim()),
      helper: "Used when a post needs a clear next step.",
    },
  ];
}

export function campaignMemoryCompletion(
  memory: CampaignMemory,
  identity: BrandMemoryIdentity = {},
): {
  readyCount: number;
  totalCount: number;
  signals: CampaignMemorySignal[];
  complete: CampaignMemorySignal[];
  missing: CampaignMemorySignal[];
} {
  const signals = campaignMemorySignals(memory, identity);
  const complete = signals.filter((signal) => signal.complete);
  return {
    readyCount: complete.length,
    totalCount: signals.length,
    signals,
    complete,
    missing: signals.filter((signal) => !signal.complete),
  };
}

export function buildCampaignMemoryContext(
  memory: CampaignMemory,
  identity: BrandMemoryIdentity = {},
): string {
  const services = sanitizeServiceMenu(memory.service_menu);
  const proof = sanitizeProofPoints(memory.proof_points);
  const booking = memory.booking_preferences;
  const defaults = memory.campaign_defaults;
  const rules = [
    ...(defaults.must_mention ?? []).map((item) => `Must mention: ${item}`),
    ...(defaults.avoid_phrases ?? []).map((item) => `Avoid phrase: ${item}`),
  ];

  return [
    "Brand DNA to apply:",
    identity.businessName ? `Business: ${identity.businessName}.` : "",
    identity.toneOfVoice ? `Tone of voice: ${identity.toneOfVoice}.` : "",
    identity.brandVibe ? `Brand vibe: ${identity.brandVibe}.` : "",
    identity.primaryColour || identity.secondaryColour
      ? `Colours: ${joinDistinct([identity.primaryColour, identity.secondaryColour])}.`
      : "",
    identity.fontFamily ? `Font preference: ${identity.fontFamily}.` : "",
    identity.logoUrl ? "Logo is available and should be used where the format supports it." : "",
    services.length ? `Services/prices: ${services.map(serviceDisplay).join("; ")}.` : "",
    booking.booking_link || booking.default_cta || booking.preferred_booking_method
      ? `Booking details: ${joinDistinct([booking.default_cta, booking.booking_link, booking.preferred_booking_method])}.`
      : "",
    booking.lead_time ? `Booking lead time: ${booking.lead_time}.` : "",
    booking.quiet_periods ? `Quiet periods to fill: ${booking.quiet_periods}.` : "",
    defaults.current_offer ? `Current offer: ${defaults.current_offer}.` : "",
    defaults.offer_terms ? `Offer terms: ${defaults.offer_terms}.` : "",
    defaults.offer_expiry ? `Offer deadline: ${defaults.offer_expiry}.` : "",
    proof.length ? `Proof points: ${proof.map((point) => [point.title, point.result, point.notes].filter(Boolean).join(" - ")).join("; ")}.` : "",
    rules.length ? `Content rules: ${rules.join("; ")}.` : "",
    "Use this memory to make the posts feel specific to the business. Do not invent prices, deadlines, policies, or booking links that are not listed.",
  ].filter(Boolean).join("\n");
}

function serviceWithTag(memory: CampaignMemory, tag: string): ServiceMenuItem | null {
  const normalizedTag = tag.toLowerCase();
  return sanitizeServiceMenu(memory.service_menu).find((service) =>
    service.seasonal_tags?.some((item) => item.toLowerCase().includes(normalizedTag)),
  ) ?? null;
}

export function inferCampaignMemoryDetails(presetId: string, memory: CampaignMemory): { offerDetails: string; campaignContext: string } {
  const priority = priorityServiceName(memory.service_menu);
  const booking = memory.booking_preferences;
  const defaults = memory.campaign_defaults;
  const firstProof = sanitizeProofPoints(memory.proof_points)[0];
  const holidayService = serviceWithTag(memory, "holiday")?.name || priority;

  if (presetId === "payday_booking_push") {
    return { offerDetails: priority, campaignContext: [booking.default_cta, booking.booking_link].filter(Boolean).join("\n") };
  }
  if (presetId === "pre_holiday_appointments") {
    return { offerDetails: holidayService, campaignContext: [booking.lead_time, booking.default_cta, booking.booking_link].filter(Boolean).join("\n") };
  }
  if (presetId === "client_results_to_bookings") {
    return { offerDetails: firstProof?.result || "", campaignContext: [firstProof?.service, firstProof?.notes].filter(Boolean).join("\n") };
  }
  if (presetId === "price_increase_announcement") {
    const priceService = sanitizeServiceMenu(memory.service_menu).find((service) => service.price_from)?.name || priority;
    return { offerDetails: defaults.offer_expiry || "", campaignContext: [priceService, defaults.offer_terms].filter(Boolean).join("\n") };
  }
  if (presetId === "slow_week_filler") {
    return { offerDetails: booking.quiet_periods || "", campaignContext: [booking.default_cta, booking.booking_link].filter(Boolean).join("\n") };
  }
  return { offerDetails: defaults.current_offer || priority, campaignContext: [booking.default_cta, booking.booking_link].filter(Boolean).join("\n") };
}
