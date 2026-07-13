import type { ReactNode } from "react";
import type { TemplateContentProps } from "@/types/theme";
import { cn } from "@/lib/utils";
import { resolveVisualRecipeId } from "@/lib/visualRecipeRegistry";
import { headlineLeadingClass, labelClass } from "./templateTypography";

function lines(value?: string, fallback: string[] = []): string[] {
  const parsed = (value ?? "")
    .split(/\n|\||,|;/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);
  return parsed.length ? parsed : fallback;
}

function imageSet(props: TemplateContentProps): string[] {
  return [props.image, ...(props.images ?? [])].filter((item): item is string => Boolean(item));
}

function photoDominance(theme: TemplateContentProps["theme"]) {
  return theme.photoDominance ?? "balanced";
}

function headingClass(theme: TemplateContentProps["theme"], fallback = "text-[82px]") {
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? (theme.headingProps ? undefined : "medium");
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[56px]",
    medium: "text-[72px]",
    large: fallback,
    oversized: "text-[112px]",
  }[scale];
  const weightClass = weight
    ? {
        light: "font-light",
        regular: "font-normal",
        medium: "font-medium",
        bold: "font-bold",
        black: "font-black",
      }[weight]
    : theme.headingProps?.weight;
  const spacingClass = {
    tight: "tracking-tight",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]",
  }[spacing];

  return cn(
    scaleClass,
    headlineLeadingClass(scale),
    weightClass,
    spacingClass,
    theme.headingProps?.transform,
  );
}

function textPlacementClass(theme: TemplateContentProps["theme"]) {
  const placement = theme.textPlacement ?? "caption-strip";
  if (placement === "center") return "items-center text-center";
  if (placement === "top-left" || placement === "bottom-left") return "items-start text-left";
  if (placement === "split-panel") return "items-start text-left";
  return theme.textAlign === "center" ? "items-center text-center" : "items-start text-left";
}

function frameStyle(theme: TemplateContentProps["theme"]) {
  const frame = theme.imageFrameStyle ?? "soft-card";
  const borderWidth = theme.borderWeight === "bold" ? 4 : theme.borderWeight === "standard" ? 2 : theme.borderWeight === "none" ? 0 : 1;
  if (frame === "none" || frame === "full-bleed") return { border: "0 solid transparent", borderRadius: "0px", background: theme.background };
  if (frame === "editorial-crop") return { border: `${borderWidth}px solid ${theme.border}`, borderRadius: "2px", background: theme.background };
  if (frame === "thin-border") return { border: `1px solid ${theme.border}`, borderRadius: "12px", background: theme.background };
  return { border: `${borderWidth}px solid ${theme.border}`, borderRadius: theme.radiusInner || "24px", background: theme.background };
}

function imageClass(theme: TemplateContentProps["theme"]) {
  const crop = theme.imageCropStyle ?? "natural";
  if (crop === "framed") return "h-full w-full object-contain";
  return "h-full w-full object-cover";
}

function overlayStyle(theme: TemplateContentProps["theme"]) {
  const strength = theme.overlayStrength ?? "none";
  if (strength === "none") return null;
  const opacity = strength === "strong" ? 0.58 : strength === "medium" ? 0.38 : 0.18;
  return `linear-gradient(to top, rgba(0,0,0,${opacity}), rgba(0,0,0,0))`;
}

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

function cardHeadingClass(theme: TemplateContentProps["theme"], fallbackScale: NonNullable<TemplateContentProps["theme"]["headingScale"]> = "large") {
  const scale = theme.headingScale ?? fallbackScale;
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[58px]",
    medium: "text-[74px]",
    large: "text-[92px]",
    oversized: "text-[112px]",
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

function isY2K(theme: TemplateContentProps["theme"]) {
  return theme.visualWorldId === "y2k_webcore";
}

function isEditorialLuxury(theme: TemplateContentProps["theme"]) {
  return theme.id === "editorial-luxury" || theme.visualWorldId === "editorial_luxury";
}

function recipeFor(props: TemplateContentProps, fallbackLayout: Parameters<typeof resolveVisualRecipeId>[1]) {
  return props.visualRecipeId || resolveVisualRecipeId(props.theme.visualWorldId, fallbackLayout);
}

function y2kPalette(theme: TemplateContentProps["theme"]) {
  return {
    ink: theme.text || "#FFFFFF",
    paper: theme.surface || "#ECA2C4",
    bg: theme.background || "#1E2238",
    accent: theme.accent || "#D8FF5C",
    border: theme.border || "#FFFFFF",
    muted: theme.mutedText || "#E8E6FF",
    dark: "#111217",
    burgundy: "#8D1F46",
  };
}

function Y2KBrowserFrame({
  theme,
  children,
  className,
}: {
  theme: TemplateContentProps["theme"];
  children: ReactNode;
  className?: string;
}) {
  const p = y2kPalette(theme);
  return (
    <div className={cn("relative overflow-hidden rounded-[28px] border-[3px] shadow-[8px_8px_0_rgba(0,0,0,0.35)]", className)} style={{ borderColor: p.border, background: p.bg }}>
      <div className="absolute left-0 right-0 top-0 z-20 flex h-[58px] items-center justify-between border-b-[3px] px-[28px]" style={{ borderColor: p.border, background: "rgba(255,255,255,0.9)", color: p.dark }}>
        <div className="flex gap-[10px]">
          {["#FF4F6D", "#FFD447", "#75E66B"].map((color) => (
            <span key={color} className="h-[18px] w-[18px] rounded-full border-[2px]" style={{ background: color, borderColor: p.dark }} />
          ))}
        </div>
        <div className="max-w-[460px] truncate text-[18px] font-black uppercase tracking-[0.16em]">toggled.exe</div>
        <div className="text-[34px] font-black leading-none">»</div>
      </div>
      <div className="h-full pt-[58px]">{children}</div>
    </div>
  );
}

function Y2KSticker({
  children,
  theme,
  inverted = false,
  label = false,
}: {
  children: string;
  theme: TemplateContentProps["theme"];
  inverted?: boolean;
  label?: boolean;
}) {
  const p = y2kPalette(theme);
  return (
    <div
      className={cn(
        "inline-flex w-fit border-[3px] px-[24px] py-[12px] text-[20px] font-black shadow-[5px_5px_0_rgba(0,0,0,0.32)]",
        label ? labelClass(theme) : "uppercase tracking-[0.18em]",
      )}
      style={{
        background: inverted ? p.dark : p.accent,
        borderColor: p.border,
        color: inverted ? p.ink : p.dark,
      }}
    >
      {children}
    </div>
  );
}

function Y2KHeadline({
  children,
  theme,
  className,
  scale = "large",
}: {
  children?: string;
  theme: TemplateContentProps["theme"];
  className?: string;
  scale?: "small" | "medium" | "large" | "oversized";
}) {
  const p = y2kPalette(theme);
  return (
    <h2
      data-field="headline"
      className={cn("font-black uppercase tracking-[-0.075em] [text-wrap:balance]", headlineLeadingClass(scale), className)}
      style={{
        color: p.ink,
        textShadow: `4px 4px 0 ${p.dark}`,
      }}
    >
      {children}
    </h2>
  );
}

function shortText(value: string | undefined, max = 34) {
  const text = (value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const clipped = text.slice(0, max).replace(/\s+\S*$/, "").trim();
  return clipped || text.slice(0, max);
}

function Y2KMagazineCoverPhoto(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  return (
    <div className="h-full w-full overflow-hidden p-[34px]" style={{ background: p.bg }}>
      <Y2KBrowserFrame theme={theme} className="h-full">
        <div className="grid h-full grid-rows-[auto_1fr_auto] overflow-hidden" style={{ background: p.paper }}>
          <div className="z-10 flex items-center justify-between px-[42px] py-[24px]">
            <div data-field="eyebrow" className={labelClass(theme, "text-[18px] font-black")} style={{ color: p.ink }}>
              {shortText(eyebrow || "New style", 22)}
            </div>
            {cta ? <Y2KSticker theme={theme}>{shortText(cta, 16)}</Y2KSticker> : null}
          </div>
          <div className="relative min-h-0 px-[42px]">
            <Y2KHeadline theme={theme} scale="oversized" className="relative z-10 max-w-[820px] text-[138px]">{shortText(title, 28)}</Y2KHeadline>
            <div className="absolute bottom-[12px] left-[92px] right-[42px] top-[150px] overflow-hidden border-[3px] shadow-[8px_8px_0_rgba(0,0,0,0.28)]" style={{ borderColor: p.border, background: p.dark }}>
              {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" /> : null}
            </div>
          </div>
          <div className="relative z-10 flex items-end justify-between gap-[20px] px-[42px] pb-[36px] pt-[18px]">
            {subtitle ? (
              <p data-field="subheading" className="max-w-[620px] text-[24px] font-black uppercase leading-tight tracking-[0.04em]" style={{ color: p.ink }}>
                {shortText(subtitle, 74)}
              </p>
            ) : <span />}
            <div className="text-[18px] font-black uppercase tracking-[0.18em]" style={{ color: p.ink }}>Find more inspo</div>
          </div>
        </div>
      </Y2KBrowserFrame>
    </div>
  );
}

function Y2KInspoPhotoPoster(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: p.dark }}>
      {image ? <img data-field="hero" src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" /> : null}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
      <div className="absolute left-[52px] top-[54px]"><Y2KSticker theme={theme} label>{shortText(eyebrow || "Nail inspo", 18)}</Y2KSticker></div>
      <div className="absolute bottom-[120px] left-[52px] right-[52px]">
        <Y2KHeadline theme={theme} scale="large" className="text-[116px]">{shortText(title, 26)}</Y2KHeadline>
        {subtitle ? <p data-field="subheading" className="mt-[18px] max-w-[620px] bg-black/70 px-[22px] py-[16px] text-[28px] font-bold leading-tight" style={{ color: p.ink }}>{shortText(subtitle, 68)}</p> : null}
      </div>
      {cta ? <div data-field="cta" className="absolute bottom-[50px] left-[52px]"><Y2KSticker theme={theme} inverted>{shortText(cta, 18)}</Y2KSticker></div> : null}
    </div>
  );
}

function Y2KSlotDropBoard(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  const slots = lines(subtitle, ["Tuesday 2pm", "Thursday 10am", "Friday 4pm"]);
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden p-[54px]" style={{ background: "#F7F7F3" }}>
      <div className="absolute -right-[28px] top-[54px] h-[178px] w-[112px] rotate-12 border-[4px]" style={{ borderColor: p.dark, background: p.accent }} />
      <div>
        <div data-field="eyebrow" className={labelClass(theme, "text-[18px] font-black")} style={{ color: p.burgundy }}>{shortText(eyebrow || "Open appointments", 28)}</div>
        <h2 data-field="headline" className={cn("mt-[26px] max-w-[680px] text-[92px] font-black uppercase tracking-[-0.06em]", headlineLeadingClass("medium"))} style={{ color: p.dark }}>
          {shortText(title || "Slots this week", 24)}
        </h2>
      </div>
      <div className="relative z-10 mt-auto grid gap-[16px]">
        {slots.slice(0, 4).map((slot, index) => (
          <div key={`${slot}-${index}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-[18px] border-[2px] px-[24px] py-[18px] shadow-[4px_4px_0_rgba(0,0,0,0.18)]" style={{ background: index % 2 ? p.bg : "#FFFFFF", borderColor: p.dark, color: index % 2 ? p.ink : p.dark }}>
            <span className="text-[24px] font-black">0{index + 1}</span>
            <span className="text-[34px] font-black uppercase leading-none">{shortText(slot, 24)}</span>
            <span className="text-[18px] font-black uppercase tracking-[0.16em]" style={{ color: index % 2 ? p.accent : p.burgundy }}>available</span>
          </div>
        ))}
      </div>
      {cta ? <div data-field="cta" className="relative z-10"><Y2KSticker theme={theme}>{cta}</Y2KSticker></div> : null}
    </div>
  );
}

function Y2KTreatmentZineCard(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  const benefits = lines(subtitle, ["Chrome finish", "Long-lasting", "Bookable now"]).slice(0, 3);
  return (
    <div className="grid h-full w-full grid-rows-[54fr_46fr] overflow-hidden border-[3px]" style={{ background: p.paper, borderColor: p.border }}>
      <div className="relative m-[34px] mb-0 overflow-hidden border-[3px]" style={{ borderColor: p.dark }}>
        {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" /> : null}
        <div className="absolute left-[22px] top-[22px]"><Y2KSticker theme={theme} label>{shortText(eyebrow || "Treatment", 20)}</Y2KSticker></div>
      </div>
      <div className="flex flex-col justify-between p-[34px]">
        <Y2KHeadline theme={theme} scale="medium" className="text-[86px]">{shortText(title, 22)}</Y2KHeadline>
        <div className="grid grid-cols-3 gap-[10px]">
          {benefits.map((benefit, index) => (
            <div key={`${benefit}-${index}`} className="border-[2px] px-[10px] py-[14px] text-center text-[18px] font-black uppercase leading-tight" style={{ background: index === 1 ? p.accent : "#FFFFFF", borderColor: p.dark, color: p.dark }}>
              {shortText(benefit, 16)}
            </div>
          ))}
        </div>
        {cta ? <div data-field="cta"><Y2KSticker theme={theme} inverted>{shortText(cta, 18)}</Y2KSticker></div> : null}
      </div>
    </div>
  );
}

function Y2KPixelPromoCard(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden p-[58px] text-center" style={{ background: p.paper }}>
      <div data-field="eyebrow" className={labelClass(theme, "text-[22px] font-black")} style={{ color: p.ink }}>{shortText(eyebrow || "Complete!", 24)}</div>
      <div className="h-[20px] w-[190px] rounded-full border-[4px]" style={{ borderColor: p.ink, background: "#FFFFFF" }} />
      <h2 data-field="headline" className={cn("max-w-[760px] font-mono text-[104px] font-black uppercase tracking-[0.04em]", headlineLeadingClass("large"))} style={{ color: p.burgundy }}>
        {shortText(title, 28)}
      </h2>
      {subtitle ? <p data-field="subheading" className="max-w-[640px] text-[34px] font-black uppercase tracking-[0.14em]" style={{ color: p.ink }}>{shortText(subtitle, 42)}</p> : null}
      {cta ? <div data-field="cta" className="border-b-[4px] pb-[6px] text-[30px] font-black uppercase tracking-[0.08em]" style={{ borderColor: p.burgundy, color: p.ink }}>{shortText(cta, 22)}</div> : null}
    </div>
  );
}

function Y2KInspoProofPost(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  const imgs = imageSet(props);
  return (
    <div className="flex h-full w-full flex-col gap-[22px] overflow-hidden p-[34px]" style={{ background: p.bg }}>
      <div className="flex items-center justify-between">
        <Y2KSticker theme={theme} label>{shortText(eyebrow || "Client result", 20)}</Y2KSticker>
        <div data-field="cta" className="text-[18px] font-black uppercase tracking-[0.2em]" style={{ color: p.accent }}>{shortText(cta || "Book similar", 18)}</div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-[20px]">
        {[imgs[0], imgs[1] ?? imgs[0]].map((src, index) => (
          <Y2KBrowserFrame key={`${src}-${index}`} theme={theme} className="h-full">
            <div className="relative h-full">
              {src ? <img data-field={index === 0 ? "hero" : undefined} src={src} alt="" className="h-full w-full object-cover" /> : null}
              <div className="absolute bottom-[24px] left-[24px] border-[3px] px-[18px] py-[10px] text-[20px] font-black uppercase tracking-[0.12em]" style={{ background: p.accent, borderColor: p.dark, color: p.dark }}>
                {index === 0 ? "Before" : "After"}
              </div>
            </div>
          </Y2KBrowserFrame>
        ))}
      </div>
      <div className="border-[3px] p-[24px] shadow-[7px_7px_0_rgba(0,0,0,0.35)]" style={{ background: p.paper, borderColor: p.border }}>
        <Y2KHeadline theme={theme} className="text-[70px]">{shortText(title, 28)}</Y2KHeadline>
        {subtitle ? <p data-field="subheading" className="mt-[10px] text-[24px] font-bold" style={{ color: p.dark }}>{shortText(subtitle, 72)}</p> : null}
      </div>
    </div>
  );
}

function Y2KNoticePanel(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const p = y2kPalette(theme);
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden p-[54px]" style={{ background: p.paper }}>
      <div className="absolute bottom-[70px] right-[40px] text-[210px] font-black leading-none opacity-20" style={{ color: p.burgundy }}>!</div>
      <div>
        <Y2KSticker theme={theme} label>{shortText(eyebrow || "Update", 20)}</Y2KSticker>
        <Y2KHeadline theme={theme} className="mt-[42px] max-w-[880px] text-[110px]">{shortText(title, 30)}</Y2KHeadline>
      </div>
      {subtitle ? (
        <p data-field="subheading" className="relative z-10 border-[3px] bg-white px-[30px] py-[24px] text-[34px] font-black leading-tight shadow-[7px_7px_0_rgba(0,0,0,0.28)]" style={{ borderColor: p.dark, color: p.dark }}>
          {shortText(subtitle, 92)}
        </p>
      ) : null}
      {cta ? <div data-field="cta" className="relative z-10"><Y2KSticker theme={theme} inverted>{shortText(cta, 18)}</Y2KSticker></div> : null}
    </div>
  );
}

function BrandPill({ children, theme }: { children: string; theme: TemplateContentProps["theme"] }) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "none") return null;
  if (ctaStyle === "text-link") {
    return (
      <div className="inline-flex w-fit border-b pb-[4px] text-[24px] font-medium" style={{ borderColor: theme.accent, color: theme.text }}>
        {children}
      </div>
    );
  }
  if (ctaStyle === "label") {
    return (
      <div className="inline-flex w-fit text-[20px] font-medium uppercase tracking-[0.22em]" style={{ color: theme.accent }}>
        {children}
      </div>
    );
  }
  return (
    <div
      className={cn(
        "inline-flex w-fit px-[28px] py-[14px] text-[22px] font-semibold uppercase tracking-[0.16em]",
        ctaStyle === "button" ? "rounded-[10px]" : "rounded-full",
      )}
      style={{ background: theme.accent, color: theme.ctaText, border: ctaStyle === "button" ? `2px solid ${theme.accent}` : undefined }}
    >
      {children}
    </div>
  );
}

function editorialLuxuryPalette(theme: TemplateContentProps["theme"]) {
  return {
    black: theme.background || "#090806",
    ivory: theme.surface || "#F4EFE8",
    ink: theme.text || "#F8F2EA",
    muted: theme.mutedText || "#C8B7A0",
    gold: theme.accent || "#C8A765",
    border: theme.border || "#3A3228",
    paperInk: "#090806",
  };
}

function EditorialLuxuryLabel({ children, theme, dark = false }: { children?: string; theme: TemplateContentProps["theme"]; dark?: boolean }) {
  const p = editorialLuxuryPalette(theme);
  return (
    <div
      className={labelClass(theme, "inline-flex w-fit items-center gap-[12px] text-[18px] font-medium")}
      style={{ color: dark ? p.black : p.gold }}
    >
      <span className="h-px w-[58px]" style={{ background: dark ? p.black : p.gold }} />
      <span>{shortText(children || "Townhouse", 24)}</span>
    </div>
  );
}

function EditorialLuxuryCta({ children, theme, dark = false }: { children?: string; theme: TemplateContentProps["theme"]; dark?: boolean }) {
  if (!children) return null;
  const p = editorialLuxuryPalette(theme);
  return (
    <div
      data-field="cta"
      className="inline-flex w-fit border-t pt-[12px] text-[20px] font-medium uppercase tracking-[0.24em]"
      style={{ borderColor: p.gold, color: dark ? p.black : p.ink }}
    >
      {shortText(children, 22)}
    </div>
  );
}

function EditorialLuxuryPhotoShowcase(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = editorialLuxuryPalette(theme);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: p.black }}>
      {image ? <img data-field="hero" src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(9,8,6,0.82), rgba(9,8,6,0.18) 58%, rgba(9,8,6,0.66))" }} />
      <div className="absolute left-[54px] right-[54px] top-[54px] flex items-center justify-between">
        <EditorialLuxuryLabel theme={theme}>{eyebrow || "Nail showcase"}</EditorialLuxuryLabel>
        <div className="h-[86px] w-[86px] rounded-full border" style={{ borderColor: p.gold }} />
      </div>
      <div className="absolute bottom-[72px] left-[54px] max-w-[720px]">
        <h2 data-field="headline" className={cn("text-[124px] font-light tracking-[-0.055em]", headlineLeadingClass("large"))} style={{ color: p.ink }}>
          {shortText(title, 30)}
        </h2>
        {subtitle ? (
          <p data-field="subheading" className="mt-[24px] max-w-[560px] text-[28px] font-light leading-tight" style={{ color: p.muted }}>
            {shortText(subtitle, 82)}
          </p>
        ) : null}
        <div className="mt-[34px]"><EditorialLuxuryCta theme={theme}>{cta}</EditorialLuxuryCta></div>
      </div>
    </div>
  );
}

function EditorialLuxurySlotsBoard(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = editorialLuxuryPalette(theme);
  const slots = lines(subtitle, ["Wednesday 12:30", "Friday 16:00", "Saturday waitlist"]).slice(0, 3);
  return (
    <div className="grid h-full w-full grid-cols-[44fr_56fr] overflow-hidden" style={{ background: p.ivory }}>
      <div className="relative overflow-hidden" style={{ background: p.black }}>
        {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover opacity-95" /> : null}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(9,8,6,0.52), transparent)" }} />
        <div className="absolute bottom-[42px] left-[38px] right-[38px]">
          <EditorialLuxuryLabel theme={theme}>{eyebrow || "Availability"}</EditorialLuxuryLabel>
        </div>
      </div>
      <div className="flex flex-col justify-between p-[58px]" style={{ color: p.paperInk }}>
        <div>
          <h2 data-field="headline" className={cn("max-w-[520px] text-[92px] font-light tracking-[-0.045em]", headlineLeadingClass("medium"))}>
            {shortText(title || "Appointments this week", 30)}
          </h2>
          <div className="mt-[30px] h-px w-full" style={{ background: p.gold }} />
        </div>
        <div className="grid gap-[18px]">
          {slots.map((slot, index) => (
            <div key={`${slot}-${index}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-[18px] border-b pb-[18px]" style={{ borderColor: p.border }}>
              <span className="text-[20px] uppercase tracking-[0.24em]" style={{ color: p.gold }}>0{index + 1}</span>
              <span className="text-[34px] font-light leading-none">{shortText(slot, 28)}</span>
              <span className="text-[15px] uppercase tracking-[0.22em]" style={{ color: p.gold }}>open</span>
            </div>
          ))}
        </div>
        <EditorialLuxuryCta theme={theme} dark>{cta || "Reserve a time"}</EditorialLuxuryCta>
      </div>
    </div>
  );
}

function EditorialLuxuryTreatmentCard(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const p = editorialLuxuryPalette(theme);
  const benefits = lines(subtitle, ["Clean cuticle work", "Gloss finish", "Long-wear structure"]).slice(0, 3);
  return (
    <div className="grid h-full w-full grid-rows-[58fr_42fr] overflow-hidden" style={{ background: p.black }}>
      <div className="relative mx-[52px] mt-[52px] overflow-hidden border" style={{ borderColor: p.gold }}>
        {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" /> : null}
        <div className="absolute left-[32px] top-[30px]"><EditorialLuxuryLabel theme={theme}>{eyebrow || "Service note"}</EditorialLuxuryLabel></div>
      </div>
      <div className="grid grid-cols-[54fr_46fr] gap-[34px] p-[52px]">
        <div>
          <h2 data-field="headline" className={cn("text-[86px] font-light tracking-[-0.045em]", headlineLeadingClass("medium"))} style={{ color: p.ink }}>
            {shortText(title, 28)}
          </h2>
          <div className="mt-[28px]"><EditorialLuxuryCta theme={theme}>{cta || "Book the look"}</EditorialLuxuryCta></div>
        </div>
        <div className="flex flex-col justify-end gap-[14px]">
          {benefits.map((benefit, index) => (
            <div key={`${benefit}-${index}`} className="border-b pb-[12px] text-[24px] font-light leading-tight" style={{ borderColor: p.border, color: p.muted }}>
              <span className="mr-[14px] text-[15px] uppercase tracking-[0.22em]" style={{ color: p.gold }}>0{index + 1}</span>
              {shortText(benefit, 34)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PhotoPost(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const dominance = photoDominance(theme);
  const imageFlex = dominance === "high" ? 1.35 : dominance === "low" ? 0.72 : 1;
  const copyPadding = theme.density === "compact" ? 26 : dominance === "high" ? 32 : dominance === "low" ? 58 : 42;
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col gap-[28px] p-[42px]" style={{ background: theme.background, color: theme.text }}>
      <div
        className="relative min-h-0 overflow-hidden border"
        style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, flex: imageFlex }}
      >
        {image ? <img data-field="hero" src={image} alt="" className={imageClass(theme)} /> : null}
      </div>
      <div
        className={cn("flex shrink-0 flex-col border", textPlacementClass(theme))}
        style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, padding: copyPadding }}
      >
        {eyebrow ? (
          <div data-field="eyebrow" className={labelClass(theme, "mb-[16px] text-[22px] font-medium")} style={{ color: mutedOnSurface }}>
            {eyebrow}
          </div>
        ) : null}
        <h2 data-field="headline" className={cardHeadingClass(theme, "medium")} style={{ color: theme.text }}>
          {title}
        </h2>
        {subtitle ? (
          <p data-field="subheading" className="mt-[18px] max-w-[760px] text-[30px] leading-tight" style={{ color: mutedOnSurface }}>
            {subtitle}
          </p>
        ) : null}
        {cta ? <div data-field="cta" className="mt-[26px]"><BrandPill theme={theme}>{cta}</BrandPill></div> : null}
      </div>
    </div>
  );
}

export function SlotsBoard(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const slots = lines(subtitle, ["Tuesday afternoon", "Friday morning", "Limited spaces"]);
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[58px]" style={{ background: theme.background, color: theme.text }}>
      <div className={cn("grid gap-[30px]", photo ? "grid-cols-[minmax(0,1fr)_330px] items-start" : "grid-cols-1")}>
        <div className={cn("flex flex-col", textPlacementClass(theme))}>
          <div data-field="eyebrow" className={labelClass(theme, "text-[24px] font-medium")} style={{ color: mutedOnBackground }}>
            {eyebrow || "Open appointments"}
          </div>
          <h2 data-field="headline" className={cn("mt-[28px] max-w-[780px]", cardHeadingClass(theme, "large"))} style={{ color: theme.text }}>
            {title || "Slots this week"}
          </h2>
        </div>
        {photo ? (
          <div
            className="relative h-[330px] overflow-hidden border"
            style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
          >
            <img data-field="hero" src={photo} alt="" className={imageClass(theme)} />
          </div>
        ) : null}
      </div>
      <div className="grid gap-[22px]">
        {slots.slice(0, 4).map((slot, index) => (
          <div
            key={`${slot}-${index}`}
            className="flex items-center justify-between border px-[34px] py-[26px]"
            style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
          >
            <span className="text-[42px] font-semibold leading-none" style={{ color: theme.text }}>{slot}</span>
            <span className="text-[22px] uppercase tracking-[0.16em]" style={{ color: mutedOnSurface }}>available</span>
          </div>
        ))}
      </div>
      <div data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
    </div>
  );
}

export function TreatmentSpotlight(props: TemplateContentProps) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const benefits = lines(subtitle, ["Looks polished", "Easy to book", "Made for your routine"]).slice(0, 3);
  const dominance = photoDominance(theme);
  const rows = dominance === "high" ? "62fr 38fr" : dominance === "low" ? "42fr 58fr" : "54fr 46fr";
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  return (
    <div className="grid h-full min-h-0 w-full flex-1 gap-[28px] p-[42px]" style={{ background: theme.background, color: theme.text, gridTemplateRows: rows }}>
      <div className="relative overflow-hidden border" style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}>
        {image ? <img data-field="hero" src={image} alt="" className={imageClass(theme)} /> : null}
      </div>
      <div
        className={cn("flex min-h-0 flex-col justify-between border p-[46px]", textPlacementClass(theme))}
        style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
      >
        <div className={cn("flex flex-col", textPlacementClass(theme))}>
          <div data-field="eyebrow" className={labelClass(theme, "text-[22px] font-medium")} style={{ color: mutedOnSurface }}>
            {eyebrow || "Treatment spotlight"}
          </div>
          <h2 data-field="headline" className={cn("mt-[18px]", cardHeadingClass(theme, "large"))} style={{ color: theme.text }}>
            {title}
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-[14px]">
          {benefits.map((benefit, index) => (
            <div
              key={`${benefit}-${index}`}
              className="border px-[20px] py-[18px] text-[24px] leading-tight"
              style={{ background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text }}
            >
              {benefit}
            </div>
          ))}
        </div>
        <div data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
      </div>
    </div>
  );
}

export function ProofPost(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const imgs = imageSet(props);
  const dominance = photoDominance(theme);
  const imageFlex = dominance === "high" ? 1.35 : dominance === "low" ? 0.78 : 1;
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  const labelText = readableMutedColor(theme.mutedText, theme.background, theme.text);
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col gap-[24px] p-[42px]" style={{ background: theme.background, color: theme.text }}>
      <div className="grid min-h-0 grid-cols-2 gap-[24px]" style={{ flex: imageFlex }}>
        {[imgs[0], imgs[1] ?? imgs[0]].map((src, index) => (
          <div key={`${src}-${index}`} className="relative overflow-hidden border" style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}>
            {src ? <img data-field={index === 0 ? "hero" : undefined} src={src} alt="" className={imageClass(theme)} /> : null}
            <div className="absolute left-[24px] top-[24px] border px-[20px] py-[10px] text-[20px] uppercase tracking-[0.16em]" style={{ background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: labelText }}>
              {index === 0 ? "Before" : "After"}
            </div>
          </div>
        ))}
      </div>
      <div className={cn("border p-[42px]", textPlacementClass(theme))} style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}>
        <div data-field="eyebrow" className={labelClass(theme, "text-[22px] font-medium")} style={{ color: mutedOnSurface }}>{eyebrow || "Client result"}</div>
        <h2 data-field="headline" className={cn("mt-[12px]", cardHeadingClass(theme, "medium"))} style={{ color: theme.text }}>{title}</h2>
        {subtitle ? <p data-field="subheading" className="mt-[14px] text-[28px]" style={{ color: mutedOnSurface }}>{subtitle}</p> : null}
        <span data-field="cta" className="hidden">{cta}</span>
      </div>
    </div>
  );
}

export function ChecklistPost(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const items = lines(subtitle, ["Nails", "Toes", "Brows", "Lashes"]);
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[58px]" style={{ background: theme.background, color: theme.text }}>
      <div className={cn("flex flex-col", textPlacementClass(theme))}>
        <div data-field="eyebrow" className={labelClass(theme, "text-[24px] font-medium")} style={{ color: mutedOnBackground }}>{eyebrow || "Checklist"}</div>
        <h2 data-field="headline" className={cn("mt-[24px] max-w-[820px]", cardHeadingClass(theme, "large"))} style={{ color: theme.text }}>{title}</h2>
      </div>
      {photo ? (
        <div
          className="relative my-[28px] h-[260px] overflow-hidden border"
          style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
        >
          <img data-field="hero" src={photo} alt="" className={imageClass(theme)} />
        </div>
      ) : null}
      <div className="grid gap-[22px]">
        {items.slice(0, photo ? 4 : 5).map((item, index) => (
          <div key={`${item}-${index}`} className="flex items-center gap-[24px] border px-[32px] py-[24px]" style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}>
            <span className={cn("flex h-[44px] w-[44px] items-center justify-center text-[18px] font-semibold uppercase tracking-[0.08em]", theme.ctaStyle === "button" ? "rounded-[8px]" : "rounded-full")} style={{ background: theme.accent, color: theme.ctaText }}>ok</span>
            <span className="text-[42px] font-medium leading-tight" style={{ color: theme.text }}>{item}</span>
          </div>
        ))}
      </div>
      <div data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
    </div>
  );
}

export function VoucherCard(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  return (
    <div className="flex h-full min-h-0 w-full flex-1 items-center justify-center p-[48px]" style={{ background: theme.surface, color: theme.text }}>
      <div className={cn("flex h-full w-full flex-col justify-between overflow-hidden border p-[58px]", textPlacementClass(theme))} style={{ background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner }}>
        <div className="w-full">
          <div data-field="eyebrow" className={labelClass(theme, "text-[24px] font-medium")} style={{ color: mutedOnBackground }}>{eyebrow || "Gift voucher"}</div>
          {photo ? (
            <div
              className="mt-[28px] h-[340px] w-full overflow-hidden border"
              style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }}
            >
              <img data-field="hero" src={photo} alt="" className={imageClass(theme)} />
            </div>
          ) : null}
        </div>
        <div className={photo ? "mt-[34px]" : undefined}>
          <h2 data-field="headline" className={cardHeadingClass(theme, "oversized")} style={{ color: theme.text }}>{title || "Gift voucher"}</h2>
          {subtitle ? <p data-field="subheading" className="mt-[28px] max-w-[720px] text-[34px] leading-tight" style={{ color: mutedOnBackground }}>{subtitle}</p> : null}
        </div>
        <div className="flex items-end justify-between gap-[24px]">
          <div className="h-[96px] w-[96px] shrink-0 rounded-full" style={{ background: theme.accent }} />
          <div data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
        </div>
      </div>
    </div>
  );
}

export function NoticePost(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  return (
    <div className={cn("flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[64px]", textPlacementClass(theme))} style={{ background: theme.background, color: theme.text }}>
      <div data-field="eyebrow" className={labelClass(theme, "text-[24px] font-medium")} style={{ color: mutedOnBackground }}>{eyebrow || "Update"}</div>
      <div>
        <h2 data-field="headline" className={cn("max-w-[840px]", cardHeadingClass(theme, "large"))} style={{ color: theme.text }}>{title}</h2>
        {subtitle ? <p data-field="subheading" className="mt-[28px] max-w-[760px] text-[34px] leading-tight" style={{ color: mutedOnBackground }}>{subtitle}</p> : null}
      </div>
      <div data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
    </div>
  );
}

export function MenuCard(props: TemplateContentProps) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const items = lines(subtitle, ["BIAB refresh", "Gel toes", "Nail art add-on"]);
  const mutedOnSurface = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  const mutedOnBackground = readableMutedColor(theme.mutedText, theme.background, theme.text);
  return (
    <div className={cn("flex h-full min-h-0 w-full flex-1 flex-col border p-[56px]", textPlacementClass(theme))} style={{ background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text }}>
      {photo ? (
        <div
          className="relative mb-[34px] h-[300px] w-full overflow-hidden border"
          style={{ background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner }}
        >
          <img data-field="hero" src={photo} alt="" className={imageClass(theme)} />
        </div>
      ) : null}
      <div data-field="eyebrow" className={labelClass(theme, "text-[24px] font-medium")} style={{ color: mutedOnSurface }}>{eyebrow || "Service menu"}</div>
      <h2 data-field="headline" className={cn("mt-[18px]", cardHeadingClass(theme, "large"))} style={{ color: theme.text }}>{title}</h2>
      <div className="mt-[38px] grid gap-[18px]">
        {items.slice(0, photo ? 4 : 5).map((item, index) => (
          <div key={`${item}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[24px] border px-[30px] py-[24px]" style={{ background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text }}>
            <span className="min-w-0 text-[34px] font-medium leading-tight">{item}</span>
            <span className="text-[22px] uppercase tracking-[0.18em]" style={{ color: mutedOnBackground }}>bookable</span>
          </div>
        ))}
      </div>
      <div className="mt-auto" data-field="cta">{cta ? <BrandPill theme={theme}>{cta}</BrandPill> : null}</div>
    </div>
  );
}
