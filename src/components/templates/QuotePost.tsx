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
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[72px]",
    medium: "text-[90px]",
    large: "text-[112px]",
    oversized: "text-[130px]",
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

/** Image + quote overlay. No CTA.
 * Canvas: 1080×1350
 * Quote: 90-120px
 * Quote width: ~78%
 * Padding: 64px
 */
export function QuotePost({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  const label = eyebrow?.trim() || subtitle?.trim();
  const mutedColor = readableMutedColor(theme.mutedText, theme.background, theme.text);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden" style={{ background: theme.background, color: theme.text }}>
      <div className="flex h-full min-h-0 flex-col gap-[42px] p-[64px]">
        <div
          className="relative h-[42%] min-h-0 shrink-0 overflow-hidden border"
          style={{
            background: theme.surface,
            borderColor: theme.border,
            borderRadius: theme.radiusInner,
          }}
        >
          {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" /> : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          {label ? (
            <div
              data-field="eyebrow"
              className={labelClass(theme, "mb-[22px] text-[24px] font-medium")}
              style={{ color: mutedColor }}
            >
              {label}
            </div>
          ) : null}

          {title ? (
            <h2
              data-field="headline"
              className={cn(
                "max-w-[82%] overflow-hidden",
                headingClass(theme),
              )}
              style={{
                color: theme.text,
                display: "-webkit-box",
                WebkitLineClamp: 4,
                WebkitBoxOrient: "vertical",
              }}
            >
              {title.split("\n").map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h2>
          ) : null}
          
          {subtitle && eyebrow ? (
            <div 
              data-field="subheading" 
              className={labelClass(theme, "mt-6 text-[26px]")}
              style={{ color: mutedColor }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>

        <span data-field="cta" style={{ display: "none" }} aria-hidden />
      </div>
    </div>
  );
}
