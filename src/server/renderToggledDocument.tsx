import { Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditorialSplit } from "@/components/templates/EditorialSplit";
import { HeroCampaign } from "@/components/templates/HeroCampaign";
import { MoodboardGrid } from "@/components/templates/MoodboardGrid";
import { PromoCard } from "@/components/templates/PromoCard";
import { QuotePost } from "@/components/templates/QuotePost";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { TypographyPost } from "@/components/templates/TypographyPost";
import type { CreativeRowForToggled, ToggledFieldsV1 } from "@/lib/toggledFields";
import { mergeToggledFieldsFromCreative, resolveToggledMarkers } from "@/lib/toggledFields";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import { toggledFieldsToTemplateProps } from "@/lib/toggledPreviewProps";
import { parseCreativeAspectFormat, creativeAspectDimensions } from "@/lib/creativeFormat";
import { toggledFormatAdaptationCss } from "@/lib/toggledFormatAdaptation";
import { downtownMuse, nightLuxe, studioMinimal } from "@/themes";
import type { TemplateContentProps, Theme } from "@/types/theme";

const THEME_MAP: Record<ToggledThemeId, Theme> = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
};

/**
 * Returns perceived luminance (0–1) for a hex colour.
 * Used to pick a legible CTA text colour against an arbitrary brand primary.
 */
function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export type HeadingStyle =
  | "light-editorial"
  | "bold-uppercase"
  | "modern-medium"
  | "serif-elegant"
  | "heavy-condensed";

export type BrandOverrides = {
  // Phase 1 — basic colour + font
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  // Phase 2 — full generated theme
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  surfaceColor?: string;
  borderColor?: string;
  heroOverlay?: string;
  promoVariant?: "stacked" | "fullbleed";
  ctaRadiusClass?: string;
  radiusCard?: string;
  innerSpacing?: number;
  headingStyle?: HeadingStyle;
  imageBrightness?: number;
  imageContrast?: number;
  imageSaturation?: number;
};

/**
 * Resolved Tailwind heading classes keyed by HeadingStyle token.
 * Templates apply these instead of branching on theme.id.
 */
export const HEADING_STYLE_PROPS: Record<
  HeadingStyle,
  { weight: string; tracking: string; transform: string; leading: string }
> = {
  "light-editorial": { weight: "font-light",  tracking: "tracking-tight",     transform: "",          leading: "leading-[0.9]"  },
  "bold-uppercase":  { weight: "font-black",  tracking: "tracking-[-0.08em]", transform: "uppercase", leading: "leading-[0.85]" },
  "modern-medium":   { weight: "font-medium", tracking: "tracking-[-0.03em]", transform: "",          leading: "leading-[0.92]" },
  "serif-elegant":   { weight: "font-light",  tracking: "tracking-[-0.02em]", transform: "",          leading: "leading-[0.92]" },
  "heavy-condensed": { weight: "font-bold",   tracking: "tracking-[-0.06em]", transform: "uppercase", leading: "leading-[0.85]" },
};

/**
 * Shape stored in brand_assets.style_profile_cache after generate-brand-theme runs.
 * Converting this to BrandOverrides drives the full generated theme render.
 */
export type GeneratedThemeCache = {
  baseThemeId: "studio-minimal" | "downtown-muse" | "night-luxe";
  backgroundColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  surfaceColor: string;
  borderColor: string;
  heroOverlay: string;
  promoVariant: "stacked" | "fullbleed";
  ctaRadiusClass: string;
  radiusCard: string;
  innerSpacing: number;
  headingStyle: HeadingStyle;
  imageBrightness: number;
  imageContrast: number;
  imageSaturation: number;
  fontFamily?: string;
  generatedAt: string;
};

/** Convert a cached generated theme into BrandOverrides for renderToggledDocument. */
export function generatedThemeToBrandOverrides(cache: GeneratedThemeCache): BrandOverrides {
  return {
    primaryColor: cache.accentColor,
    fontFamily: cache.fontFamily,
    backgroundColor: cache.backgroundColor,
    textColor: cache.textColor,
    mutedTextColor: cache.mutedTextColor,
    accentColor: cache.accentColor,
    surfaceColor: cache.surfaceColor,
    borderColor: cache.borderColor,
    heroOverlay: cache.heroOverlay,
    promoVariant: cache.promoVariant,
    ctaRadiusClass: cache.ctaRadiusClass,
    radiusCard: cache.radiusCard,
    innerSpacing: cache.innerSpacing,
    headingStyle: cache.headingStyle,
    imageBrightness: cache.imageBrightness,
    imageContrast: cache.imageContrast,
    imageSaturation: cache.imageSaturation,
  };
}

/**
 * Overlays brand colours, font, and Phase 2 theme tokens onto a preset theme.
 * Fields not present in overrides retain their preset values.
 */
function applyBrandOverrides(base: Theme, overrides: BrandOverrides | undefined): Theme {
  if (!overrides) return base;
  if (!Object.values(overrides).some((v) => v !== undefined)) return base;

  const theme = { ...base };

  // Structural colours
  if (overrides.backgroundColor) theme.background = overrides.backgroundColor;
  if (overrides.textColor) theme.text = overrides.textColor;
  if (overrides.mutedTextColor) theme.mutedText = overrides.mutedTextColor;
  if (overrides.surfaceColor) {
    theme.surface = overrides.surfaceColor;
    theme.splitTextPanelBg = overrides.surfaceColor;
    theme.promoCardBackground = overrides.surfaceColor;
  }
  if (overrides.borderColor) theme.border = overrides.borderColor;

  // Accent: Phase 2 accentColor takes precedence over Phase 1 primaryColor
  const accent = overrides.accentColor || overrides.primaryColor;
  if (accent) {
    const isLight = hexLuminance(accent) > 0.45;
    theme.accent = accent;
    theme.ctaBackground = accent;
    theme.ctaText = isLight ? "#0a0a0a" : "#ffffff";
    theme.promoTitleColor = accent;
    theme.moodboardLabelBg = accent;
    theme.moodboardLabelText = isLight ? "#0a0a0a" : "#ffffff";
    if (theme.heroBadge) {
      theme.heroBadge = {
        ...theme.heroBadge,
        className: theme.heroBadge.className
          ?.replace(/bg-\[#[0-9a-fA-F]+\]/, `bg-[${accent}]`)
          .replace(/bg-\[\w+\]/, `bg-[${accent}]`) ?? theme.heroBadge.className,
      };
    }
  }

  // Layout + shape
  if (overrides.heroOverlay) theme.heroOverlay = overrides.heroOverlay;
  if (overrides.promoVariant) theme.promoVariant = overrides.promoVariant;
  if (overrides.ctaRadiusClass) theme.ctaRadiusClass = overrides.ctaRadiusClass;
  if (overrides.radiusCard) {
    theme.radiusCard = overrides.radiusCard;
    const outerPx = parseFloat(overrides.radiusCard);
    if (!isNaN(outerPx)) {
      theme.radiusInner = `${Math.max(0, outerPx - 8)}px`;
    }
  }
  if (overrides.innerSpacing !== undefined) {
    theme.spacing = { ...theme.spacing, inner: overrides.innerSpacing };
  }

  // Image treatment
  if (
    overrides.imageBrightness !== undefined ||
    overrides.imageContrast !== undefined ||
    overrides.imageSaturation !== undefined
  ) {
    theme.image = {
      brightness: overrides.imageBrightness ?? base.image.brightness,
      contrast: overrides.imageContrast ?? base.image.contrast,
      saturation: overrides.imageSaturation ?? base.image.saturation,
      blur: base.image.blur,
    };
  }

  // Typography
  if (overrides.headingStyle) {
    theme.headingProps = HEADING_STYLE_PROPS[overrides.headingStyle];
  }

  return theme;
}

function toggledVisibilityCss(f: ToggledFieldsV1): string {
  const lines: string[] = [];
  if (f.showHeader === false) {
    lines.push(
      '[data-field="headline"],[data-field="moodboardTitle"]{display:none!important}',
    );
  }
  if (f.showDescription === false) {
    lines.push(
      '[data-field="subheading"],[data-field="eyebrow"],[data-field="body"],[data-field="caption"],[data-field="moodboardEyebrow"]{display:none!important}',
    );
  }
  if (f.showCta === false) {
    lines.push('[data-field="cta"]{display:none!important}');
  }
  if (f.showLogo === false) {
    lines.push('[data-field="logo"]{display:none!important}');
  }
  if (f.showInstagramHandle === false) {
    lines.push('[data-field="instagram"]{display:none!important}');
  }
  return lines.join("\n");
}

function ToggledSsrChrome({ fields, businessName }: { fields: ToggledFieldsV1; businessName: string }) {
  const showLogo = fields.showLogo !== false;
  const showIg = fields.showInstagramHandle !== false;
  const logoUrl = showLogo && fields.logoUrl?.trim() ? fields.logoUrl.trim() : "";
  const h = showIg && fields.instagramHandle ? fields.instagramHandle.trim().replace(/^@/, "") : "";

  return (
    <Fragment>
      {logoUrl ? (
        <img
          data-field="logo"
          src={logoUrl}
          alt={businessName.slice(0, 80)}
          className="pointer-events-none absolute top-6 right-6 z-30 max-w-[200px]"
          style={{ height: "auto", maxHeight: 120 }}
        />
      ) : (
        <div data-field="logo" style={{ display: "none" }} />
      )}
      {h ? (
        <div
          data-field="instagram"
          className="pointer-events-none absolute bottom-6 right-6 z-30 text-[22px] text-white/75"
        >
          @{h}
        </div>
      ) : (
        <span data-field="instagram" style={{ display: "none" }} aria-hidden />
      )}
    </Fragment>
  );
}

function fieldsToTemplateProps(theme: Theme, f: ToggledFieldsV1): TemplateContentProps {
  return toggledFieldsToTemplateProps(theme, f);
}

function renderLayoutInner(theme: Theme, layout: ToggledLayoutId, props: TemplateContentProps) {
  switch (layout) {
    case "hero":
      return <HeroCampaign {...props} />;
    case "split":
      return <EditorialSplit {...props} />;
    case "type":
      return <TypographyPost {...props} />;
    case "grid":
      return <MoodboardGrid {...props} />;
    case "promo":
      return <PromoCard {...props} />;
    case "quote":
      return <QuotePost {...props} />;
    default:
      return <HeroCampaign {...props} />;
  }
}

export type ToggledSsrDocumentInput = {
  layoutId: ToggledLayoutId;
  themeId: ToggledThemeId;
  fields: ToggledFieldsV1;
  businessName?: string;
  width?: number;
  height?: number;
  /** Tailwind export bundle; defaults to SSR build define when omitted. */
  bundledCss?: string;
  /** Brand colours and font to overlay on the preset theme. */
  brandOverrides?: BrandOverrides;
};

/** Known system fonts that don't need a Google Fonts link. */
const SYSTEM_FONTS = new Set([
  "inter", "system-ui", "sans-serif", "serif", "monospace",
  "helvetica", "helvetica neue", "arial", "georgia", "times new roman",
  "trebuchet ms", "verdana", "courier new", "impact",
]);

function buildFontLinks(brandFontFamily: string | undefined): string {
  const base = `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&display=block" />`;
  if (!brandFontFamily) return base;
  const normalized = brandFontFamily.trim().toLowerCase();
  if (SYSTEM_FONTS.has(normalized) || normalized === "inter") return base;
  const encoded = encodeURIComponent(brandFontFamily.trim()).replace(/%20/g, "+");
  return `${base}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;900&display=block" />`;
}

export function renderToggledDocument(input: ToggledSsrDocumentInput): string {
  const baseTheme = THEME_MAP[input.themeId];
  const theme = applyBrandOverrides(baseTheme, input.brandOverrides);
  const props = fieldsToTemplateProps(theme, input.fields);
  const businessName = input.businessName?.trim() || "Brand";
  const inner = renderLayoutInner(theme, input.layoutId, props);
  const chrome = <ToggledSsrChrome fields={input.fields} businessName={businessName} />;
  const exportSize = {
    width: input.width ?? 1080,
    height: input.height ?? 1350,
  };

  const cardMarkup = renderToStaticMarkup(
    <div data-toggled-layout={input.layoutId} data-toggled-theme={input.themeId} data-toggled-ssr="1">
      <TemplateFrame theme={theme} variant="export" exportOverlay={chrome} exportSize={exportSize}>
        {inner}
      </TemplateFrame>
    </div>,
  );

  const bundledCss =
    input.bundledCss ??
    (typeof __TOGGLED_EXPORT_CSS__ !== "undefined" ? __TOGGLED_EXPORT_CSS__ : "");
  const vis = toggledVisibilityCss(input.fields);
  const formatCss = toggledFormatAdaptationCss(exportSize.width, exportSize.height, input.layoutId);
  const brandFontFamily = input.brandOverrides?.fontFamily?.trim() || undefined;
  const fontLinks = buildFontLinks(brandFontFamily);
  const primaryFontCss = brandFontFamily
    ? `body { font-family: "${brandFontFamily}", "Inter", system-ui, -apple-system, sans-serif; }`
    : `body { font-family: "Inter", system-ui, -apple-system, sans-serif; }`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${exportSize.width}, height=${exportSize.height}, initial-scale=1" />
  <title>toggled.</title>
  ${fontLinks}
  <style>
    html, body { margin: 0; padding: 0; }
    ${primaryFontCss}
    ${bundledCss}
    ${vis}
    ${formatCss}
  </style>
</head>
<body>
  ${cardMarkup}
</body>
</html>`;
}

export type ToggledDbRowInput = CreativeRowForToggled & {
  instagram_handle?: string | null;
  business_name?: string | null;
  aspect_ratio?: string | null;
  brandOverrides?: BrandOverrides;
};

/** Full HTML document for a creatives row (canonical toggled_* + merged fields). */
export function renderToggledCreativeDbRow(record: ToggledDbRowInput): string | null {
  const markers = resolveToggledMarkers(record);
  if (!markers) return null;
  const fields = mergeToggledFieldsFromCreative(record);
  if (!fields) return null;
  const name =
    typeof record.business_name === "string" && record.business_name.trim()
      ? record.business_name.trim()
      : "Brand";
  const format = parseCreativeAspectFormat(record.aspect_ratio);
  const { width, height } = creativeAspectDimensions(format);
  return renderToggledDocument({
    layoutId: markers.layout,
    themeId: markers.theme,
    fields,
    businessName: name,
    width,
    height,
    brandOverrides: record.brandOverrides,
  });
}
