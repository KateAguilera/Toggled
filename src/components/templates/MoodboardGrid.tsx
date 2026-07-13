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
  const scale = theme.headingScale ?? "medium";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[38px]",
    medium: "text-[48px]",
    large: "text-[58px]",
    oversized: "text-[68px]",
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

function fourImages(images: string[] | undefined, fallback: string): string[] {
  const src = images?.filter(Boolean) ?? [];
  const out: string[] = [];
  for (let i = 0; i < 4; i++) {
    out.push(src[i] ?? src[src.length - 1] ?? fallback);
  }
  return out;
}

/** 2×2 collage. No CTA. Fourth cell: title on accent.
 * Canvas: 1080×1350
 * Grid: 2×2
 * Gap: 24px
 * Outer padding: 24px
 * Image radius: 32px
 */
export function MoodboardGrid({ theme, images, title, image, eyebrow }: TemplateContentProps) {
  const fallback = image ?? "";
  const cells = fourImages(images, fallback);
  const mutedColor = readableMutedColor(theme.mutedText, theme.surface, theme.text);

  return (
    <div
      className="grid h-full min-h-0 w-full flex-1 grid-cols-2 grid-rows-2 gap-[24px] p-[24px]"
      style={{ background: theme.background, color: theme.text }}
    >
      {cells.slice(0, 3).map((src, i) => (
        <div
          key={`${src}-${i}`}
          className="h-full w-full overflow-hidden border"
          style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
        >
          <img
            data-field={i === 0 ? "hero" : undefined}
            src={src}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
      ))}
      <div
        className="flex flex-col items-start justify-end border p-[32px]"
        style={{
          background: theme.surface,
          borderColor: theme.border,
          borderRadius: theme.radiusInner,
        }}
      >
        {eyebrow ? (
          <div
            data-field="moodboardEyebrow"
            className={labelClass(theme, "mb-[18px] text-[22px] font-medium")}
            style={{ color: mutedColor }}
          >
            {eyebrow}
          </div>
        ) : null}
        <div
          data-field="moodboardTitle"
          className={headingClass(theme)}
          style={{ color: theme.text }}
        >
          {title ?? "Moodboard Grid"}
        </div>
        <span data-field="cta" style={{ display: "none" }} aria-hidden />
      </div>
    </div>
  );
}
