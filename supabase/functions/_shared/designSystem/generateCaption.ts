import type { CopyTemplates } from "./postTypes.ts";
import type { BrandKitData } from "./generateSlotValues.ts";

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

  return {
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
  } satisfies Record<string, string>;
};

const applyTokens = (template: string, tokens: Record<string, string>) =>
  template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => tokens[key] ?? "");

export function generateCaption(
  copyTemplates: CopyTemplates,
  brandKit?: BrandKitData | null,
  seed = 0
): string {
  const captions = copyTemplates?.captions ?? [];
  if (captions.length === 0) {
    return brandKit?.handle ? `Book with @${brandKit.handle}` : "Book your next visit today.";
  }

  const tokens = buildTokens(brandKit);
  const template = captions[seed % captions.length] ?? captions[0];
  const caption = applyTokens(template, tokens).trim();

  return caption || (brandKit?.handle ? `Book with @${brandKit.handle}` : "Book your next visit today.");
}

