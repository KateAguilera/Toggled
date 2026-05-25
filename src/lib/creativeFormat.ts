export type CreativeAspectFormat = "1:1" | "4:5" | "9:16";

export const CREATIVE_FORMAT_BASE_HEIGHT = 1350 as const;
export const CREATIVE_FORMAT_BASE_WIDTH = 1080 as const;

export const CREATIVE_FORMAT_DIMENSIONS: Record<
  CreativeAspectFormat,
  { width: typeof CREATIVE_FORMAT_BASE_WIDTH; height: number }
> = {
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "9:16": { width: 1080, height: 1920 },
};

const FORMAT_SET = new Set<string>(["1:1", "4:5", "9:16"]);

export function parseCreativeAspectFormat(
  value: string | null | undefined,
): CreativeAspectFormat {
  const t = typeof value === "string" ? value.trim() : "";
  if (FORMAT_SET.has(t)) return t as CreativeAspectFormat;
  return "4:5";
}

export function draftFormatToCreativeAspect(
  format: string | null | undefined,
): CreativeAspectFormat {
  return format === "story" ? "9:16" : "4:5";
}

export function creativeAspectDimensions(
  format: CreativeAspectFormat,
): { width: number; height: number } {
  return CREATIVE_FORMAT_DIMENSIONS[format];
}
