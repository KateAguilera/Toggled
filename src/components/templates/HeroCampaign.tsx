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

function readableMutedColor(mutatedText: string, background: string, fallbackText: string): string {
  if (contrastRatio(mutatedText, background) >= 3) return mutatedText;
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

function imageFrameStyle(theme: TemplateContentProps["theme"]) {
  const frame = theme.imageFrameStyle ?? "soft-card";
  const unframed = frame === "none" || frame === "full-bleed";
  const radius = unframed ? "0px" : frame === "thin-border" || frame === "editorial-crop" ? "12px" : theme.radiusInner;
  return {
    background: theme.surface,
    borderColor: unframed ? "transparent" : theme.border,
    borderRadius: radius,
    borderWidth: unframed ? 0 : 1,
    borderStyle: "solid",
  };
}

function imageClass(theme: TemplateContentProps["theme"]) {
  return theme.imageCropStyle === "framed" ? "h-full w-full object-contain" : "h-full w-full object-cover";
}

/** Full-bleed hero. Optional eyebrow badge. No CTA. 
 * Canvas: 1080×1350
 * Title: 120-150px
 * Padding: 64px
 * Max-width: 72%
 */
export function HeroCampaign({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  const label = eyebrow?.trim() || subtitle?.trim();
  const mutedColor = readableMutedColor(theme.mutedText, theme.background, theme.text);
  const alignCenter = theme.textAlign === "center" || theme.textPlacement === "center";

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden" style={{ background: theme.background, color: theme.text }}>
      <div className="flex h-full min-h-0 flex-col gap-[34px] p-[64px]">
        <div
          className="relative h-[58%] min-h-0 shrink-0 overflow-hidden"
          data-brand-image-frame={theme.imageFrameStyle ?? undefined}
          data-brand-image-crop={theme.imageCropStyle ?? undefined}
          style={imageFrameStyle(theme)}
        >
          {image ? (
            <img data-field="hero" src={image} alt="" className={imageClass(theme)} />
          ) : null}
        </div>

        <div className={cn("shrink-0", alignCenter ? "max-w-[820px] text-center" : "max-w-[78%] text-left")}>
          {label ? (
            <div
              data-field="eyebrow"
              className={labelClass(theme, "mb-[18px] text-[24px] font-medium")}
              style={{ color: mutedColor }}
            >
              {label}
            </div>
          ) : null}

          {title ? (
            <h1
              data-field="headline"
              className={headingClass(theme)}
              style={{ color: theme.text }}
            >
              {title.split("\n").map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h1>
          ) : null}

          {subtitle && eyebrow ? (
            <p data-field="subheading" className="mt-[18px] max-w-[720px] text-[28px] leading-tight" style={{ color: mutedColor }}>
              {subtitle}
            </p>
          ) : null}

          <span data-field="cta" style={{ display: "none" }} aria-hidden />
        </div>
      </div>
    </div>
  );
}
