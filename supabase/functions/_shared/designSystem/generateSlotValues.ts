import type { CopyTemplates } from "./postTypes.ts";

export interface BrandKitData {
  handle?: string | null;
  location_enabled?: boolean | null;
  location_text?: string | null;
  booking_method?: string | null;
  booking_url?: string | null;
  services?: unknown;
  vibe?: string | null;
}

// Truncate text to fit within character limit
const truncate = (text: string, maxChars: number): string =>
  text.length > maxChars ? text.slice(0, maxChars - 1) + "…" : text;

// Default max chars for dynamic tokens (fits tightest layout constraints)
const TOKEN_MAX_CHARS: Record<string, number> = {
  service_1: 18,
  service_2: 18,
  service_3: 18,
  price_1: 10,
  price_2: 10,
  price_3: 10,
  handle: 16,
  location: 20,
  booking_method: 12,
};

const normalizeServices = (services: unknown) => {
  if (!services) return [];
  if (Array.isArray(services)) return services;
  if (typeof services === "object") {
    return Object.values(services as Record<string, unknown>);
  }
  return [];
};

const toServiceName = (item: unknown) => {
  if (typeof item === "string") return item;
  if (item && typeof item === "object") {
    const record = item as Record<string, unknown>;
    return (record.name ?? record.title ?? "").toString();
  }
  return "";
};

const toServicePrice = (item: unknown) => {
  if (!item || typeof item !== "object") return "";
  const record = item as Record<string, unknown>;
  return (record.price ?? record.cost ?? "").toString();
};

const buildTokens = (brandKit?: BrandKitData | null) => {
  const services = normalizeServices(brandKit?.services);
  const serviceNames = services.map(toServiceName).filter(Boolean);
  const servicePrices = services.map(toServicePrice);

  const location =
    brandKit?.location_enabled && brandKit?.location_text
      ? brandKit.location_text
      : "";

  const rawTokens: Record<string, string> = {
    handle: brandKit?.handle || "",
    location,
    booking_method: brandKit?.booking_method || "Book now",
    booking_url: brandKit?.booking_url || "",
    service_1: serviceNames[0] || "Service 1",
    service_2: serviceNames[1] || "Service 2",
    service_3: serviceNames[2] || "Service 3",
    price_1: servicePrices[0] || "",
    price_2: servicePrices[1] || "",
    price_3: servicePrices[2] || "",
  };

  // Apply truncation to tokens that have limits
  const tokens: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawTokens)) {
    const maxChars = TOKEN_MAX_CHARS[key];
    tokens[key] = maxChars ? truncate(value, maxChars) : value;
  }

  return tokens;
};

const applyTokens = (template: string, tokens: Record<string, string>) =>
  template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => tokens[key] ?? "");

export function generateSlotValues(
  copyTemplates: CopyTemplates,
  brandKit?: BrandKitData | null,
  seed = 0
): Record<string, string> {
  const tokens = buildTokens(brandKit);
  const slotValues: Record<string, string> = {};

  const slots = copyTemplates?.slots ?? {};
  for (const [slotName, variants] of Object.entries(slots)) {
    if (!Array.isArray(variants) || variants.length === 0) continue;
    const variant = variants[seed % variants.length] ?? variants[0];
    const value = applyTokens(variant, tokens).trim();
    if (value) {
      slotValues[slotName] = value;
    }
  }

  return slotValues;
}

