type CaptionCreative = {
  id: string;
  header_text: string | null;
  description_text: string | null;
  cta_text: string | null;
  caption_text?: string | null;
};

const GENERIC_CAPTION_PATTERNS = [
  /beauty prep/i,
  /worth booking before travel/i,
  /before travel/i,
  /don't wait/i,
  /stops? the scroll/i,
  /ready to make a statement/i,
  /dive into/i,
  /elevate your/i,
  /finished look/i,
  /clear reason to enquire/i,
  /book similar/i,
] as const;

function isGenericCaption(text: string): boolean {
  return GENERIC_CAPTION_PATTERNS.some((pattern) => pattern.test(text));
}

function firstText(...values: Array<string | null | undefined>): string {
  return values.find((value) => typeof value === "string" && value.trim())?.trim() ?? "";
}

function preHolidayFallback(creative: CaptionCreative, offerDetails: string): string {
  const focus =
    offerDetails.trim() ||
    "BIAB refreshes, gel toes, brows, lashes, or low-maintenance colour";
  return [
    firstText(creative.header_text, "Before you go away"),
    `${focus} is worth booking before clients travel.`,
    "Make the booking step clear before the suitcase is packed.",
    firstText(creative.cta_text, "Book your slot"),
  ].join("\n\n");
}

function paydayFallback(creative: CaptionCreative, offerDetails: string): string {
  const focus = offerDetails.trim() || "a treatment clients have been meaning to book";
  return [
    firstText(creative.header_text, "Payday is a good booking moment"),
    `Position ${focus} as the treat that feels planned, useful, and easy to say yes to.`,
    firstText(creative.cta_text, "Book your payday treat"),
  ].join("\n\n");
}

function clientResultsFallback(creative: CaptionCreative, offerDetails: string): string {
  const result = offerDetails.trim() || "a real client result";
  return [
    firstText(creative.header_text, "The result speaks first"),
    `Show ${result} as proof of the kind of appointment clients can book next.`,
    firstText(creative.cta_text, "Book similar"),
  ].join("\n\n");
}

export function repairedCaptionForCampaign(
  presetId: string,
  creative: CaptionCreative,
  offerDetails: string,
): string | null {
  const current = creative.caption_text?.trim() ?? "";
  if (current && !isGenericCaption(current)) return null;

  if (presetId === "pre_holiday_appointments") {
    return preHolidayFallback(creative, offerDetails);
  }

  if (presetId === "payday_booking_push") {
    return paydayFallback(creative, offerDetails);
  }

  if (presetId === "client_results_to_bookings") {
    return clientResultsFallback(creative, offerDetails);
  }

  return null;
}
