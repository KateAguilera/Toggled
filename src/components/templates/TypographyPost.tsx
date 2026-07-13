import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";
import { headlineLeadingClass, labelClass } from "./templateTypography";

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function luminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function contrastRatio(foreground: string, background: string): number {
  const fg = luminance(foreground);
  const bg = luminance(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}

function bestTextColor(background: string): string {
  return contrastRatio("#0A0A0A", background) >= contrastRatio("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}

function readableMutedColor(mutedText: string, background: string, fallbackText: string): string {
  if (contrastRatio(mutedText, background) >= 3) return mutedText;
  if (contrastRatio(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor(background);
}

function headingClass(theme: TemplateContentProps["theme"]) {
  const scale = theme.headingScale ?? "oversized";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[84px]",
    medium: "text-[104px]",
    large: "text-[122px]",
    oversized: "text-[140px]",
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black",
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]",
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase",
  }[theme.textCase ?? "sentence"];

  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}

/** Large typography + corner image. No CTA.
 * Canvas: 1080×1350
 * Title: 110-140px
 * Accent stripe: 34% width
 * Corner image: 76% width × 38% height
 * Padding: 64px
 */
export function TypographyPost({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  const topLabel = eyebrow?.trim() ? eyebrow : undefined;
  const mutedColor = readableMutedColor(theme.mutedText, theme.background, theme.text);

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden" style={{ background: theme.background, color: theme.text }}>
      <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-[64px]">
        {topLabel ? (
          <div 
            data-field="eyebrow" 
            className={labelClass(theme, "text-[26px]")}
            style={{ color: mutedColor }}
          >
            {topLabel}
          </div>
        ) : (
          <div />
        )}

        <div className="flex min-h-0 flex-1 flex-col justify-center pb-[380px]">
          <div className="max-w-[500px]">
            {title ? (
              <h2
                data-field="headline"
                className={cn(
                  "mb-8",
                  headingClass(theme),
                )}
                style={{ color: theme.text }}
              >
                {title.split("\n").map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </h2>
            ) : null}
          </div>
        </div>

        <span data-field="cta" style={{ display: "none" }} aria-hidden />

        {image ? (
          <div
            className="pointer-events-none absolute bottom-0 right-0 z-[1] overflow-hidden border"
            style={{
              width: "76%",
              height: "38%",
              background: theme.surface,
              borderColor: theme.border,
              borderTopLeftRadius: theme.radiusInner,
            }}
          >
            <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
