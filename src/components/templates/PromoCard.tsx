import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";
import { resolveVisualRecipeId } from "@/lib/visualRecipeRegistry";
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
    medium: "text-[96px]",
    large: "text-[118px]",
    oversized: "text-[138px]",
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

function ctaClass(theme: TemplateContentProps["theme"]) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "text-link") return "inline-flex w-fit border-b pb-[6px] text-[24px] font-medium";
  if (ctaStyle === "label") return "inline-flex w-fit text-[20px] font-medium uppercase tracking-[0.22em]";
  return cn(
    "inline-flex items-center px-[40px] py-[22px] text-[18px] uppercase tracking-[0.18em]",
    ctaStyle === "button" ? "rounded-[10px]" : theme.ctaRadiusClass || "rounded-full",
  );
}

function ctaInlineStyle(theme: TemplateContentProps["theme"]) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "text-link") {
    return { borderColor: theme.accent, color: theme.text };
  }
  if (ctaStyle === "label") {
    return { color: theme.accent };
  }
  return {
    background: theme.ctaBackground,
    color: theme.ctaText,
    border: ctaStyle === "button" ? `2px solid ${theme.ctaBackground}` : undefined,
  };
}

function isY2K(theme: TemplateContentProps["theme"]) {
  return theme.visualWorldId === "y2k_webcore";
}

function y2kPalette(theme: TemplateContentProps["theme"]) {
  return {
    ink: theme.text || "#FFFFFF",
    paper: theme.surface || "#ECA2C4",
    bg: theme.background || "#1E2238",
    accent: theme.accent || "#D8FF5C",
    border: theme.border || "#FFFFFF",
    dark: "#111217",
    burgundy: "#8D1F46",
  };
}

function shortText(value: string | undefined, max = 34) {
  const text = (value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const clipped = text.slice(0, max).replace(/\s+\S*$/, "").trim();
  return clipped || text.slice(0, max);
}

function Y2KPromoCard({ theme, image, title, subtitle, eyebrow, cta, meta }: TemplateContentProps) {
  const p = y2kPalette(theme);
  const showCta = Boolean(cta && theme.cta?.enabled !== false);
  const recipe = resolveVisualRecipeId(theme.visualWorldId, "promo");
  if (recipe === "y2k_pixel_promo_card") {
    return (
      <div className="relative flex h-full min-h-0 w-full flex-1 flex-col items-center justify-between overflow-hidden p-[62px] text-center" style={{ background: p.paper }}>
        <div data-field="eyebrow" className={labelClass(theme, "text-[22px] font-black")} style={{ color: p.ink }}>
          {shortText(eyebrow || meta || "Complete!", 26)}
        </div>
        <div className="h-[20px] w-[190px] rounded-full border-[4px]" style={{ borderColor: p.ink, background: "#FFFFFF" }} />
        <div>
          <div className="mb-[18px] text-[24px] font-black uppercase tracking-[0.2em]" style={{ color: p.ink }}>
            {meta ? shortText(meta, 18) : ""}
          </div>
          <div
            data-field="headline"
            className={cn(
              "max-w-[760px] font-mono text-[106px] font-black uppercase tracking-[0.04em]",
              headlineLeadingClass("large"),
              theme.tailwindOverrides?.headingClass,
            )}
            style={{ color: p.burgundy }}
          >
            {shortText(title, 30)}
          </div>
        </div>
        {subtitle ? (
          <div data-field="subheading" className="max-w-[660px] text-[30px] font-black uppercase tracking-[0.14em]" style={{ color: p.ink }}>
            {shortText(subtitle, 50)}
          </div>
        ) : null}
        {showCta ? (
          <div data-field="cta" className="border-b-[4px] pb-[6px] text-[30px] font-black uppercase tracking-[0.08em]" style={{ borderColor: p.burgundy, color: p.ink }}>
            {shortText(cta, 22)}
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden border-[4px] p-[48px]" style={{ background: p.paper, borderColor: p.border }}>
      {image ? (
        <img
          data-field="hero"
          src={image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: 0.34, filter: "contrast(1.1) saturate(1.05)" }}
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/30" />
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div data-field="eyebrow" className={labelClass(theme, "border-[3px] bg-white px-[22px] py-[12px] text-[18px] font-black shadow-[5px_5px_0_rgba(0,0,0,0.25)]")} style={{ borderColor: p.dark, color: p.burgundy }}>
            {eyebrow || "Complete!"}
          </div>
          {meta ? (
            <div className="border-[3px] px-[18px] py-[10px] text-[18px] font-black uppercase tracking-[0.16em]" style={{ background: p.accent, borderColor: p.dark, color: p.dark }}>
              {meta}
            </div>
          ) : null}
        </div>
        <div className="max-w-[840px]">
          {title ? (
            <div
              data-field="headline"
              className={cn(
                "text-[142px] font-black uppercase tracking-[-0.065em]",
                headlineLeadingClass("oversized"),
                theme.tailwindOverrides?.headingClass,
              )}
              style={{ color: p.ink, textShadow: `5px 5px 0 ${p.burgundy}` }}
            >
              {title.split("\n").map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          ) : null}
          {subtitle ? (
            <div data-field="subheading" className="mt-[26px] max-w-[620px] bg-black/72 px-[26px] py-[18px] text-[34px] font-black leading-tight" style={{ color: p.ink }}>
              {subtitle}
            </div>
          ) : null}
        </div>
        {showCta ? (
          <div data-field="cta" className="w-fit border-b-[4px] pb-[6px] text-[30px] font-black uppercase tracking-[0.1em]" style={{ borderColor: p.burgundy, color: p.ink }}>
            {cta}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Only template with CTA. Two variants: stacked (Studio Minimal) or fullbleed overlay (Downtown Muse, Night Luxe).
 * Canvas: 1080×1350
 * Image: 58% / Content: 42%
 * Title: 120-150px
 * CTA: 18-24px
 * Padding: 64px
 */
export function PromoCard({ theme, image, title, subtitle, eyebrow, cta, meta }: TemplateContentProps) {
  const showCta = Boolean(cta && theme.cta?.enabled !== false);
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  const alignCenter = theme.textAlign === "center" || theme.textPlacement === "center";

  return (
    <div
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
      style={{ background: theme.background, color: theme.text }}
    >
      <div className="flex h-full min-h-0 flex-col gap-[34px] p-[64px]">
        <div className="flex shrink-0 items-center justify-between gap-4">
          {eyebrow ? (
            <div
              data-field="eyebrow"
              className={labelClass(theme, "text-[24px] font-medium")}
              style={{ color: mutedOnBackground }}
            >
              {eyebrow}
            </div>
          ) : (
            <span />
          )}
          {meta ? (
            <div
              className={labelClass(theme, "border px-[22px] py-[10px] text-[20px]")}
              style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, color: mutedOnSurface }}
            >
              {meta}
            </div>
          ) : null}
        </div>

        <div
          className="relative h-[46%] min-h-0 shrink-0 overflow-hidden"
          data-brand-image-frame={theme.imageFrameStyle ?? undefined}
          data-brand-image-crop={theme.imageCropStyle ?? undefined}
          style={imageFrameStyle(theme)}
        >
          {image ? (
            <img data-field="hero" src={image} alt="" className={imageClass(theme)} />
          ) : null}
        </div>

        <div
          className={cn("flex min-h-0 flex-1 flex-col justify-center", alignCenter ? "items-center text-center" : "items-start text-left")}
        >
          {title ? (
            <div
              data-field="headline"
              className={headingClass(theme)}
              style={{ color: theme.text }}
            >
              {title.split("\n").map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          ) : null}
          {subtitle ? (
            <div
              data-field="subheading"
              className="mt-[24px] max-w-[620px] text-[32px] leading-tight"
              style={{ color: mutedOnBackground }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>

        {showCta ? (
          <div className={cn("shrink-0", alignCenter ? "text-center" : "text-left")}>
            <div
              data-field="cta"
              className={ctaClass(theme)}
              style={ctaInlineStyle(theme)}
            >
              {cta}
            </div>
          </div>
        ) : (
          <span data-field="cta" style={{ display: "none" }} aria-hidden />
        )}
      </div>
    </div>
  );
}
