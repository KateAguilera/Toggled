import { renderToStaticMarkup } from "react-dom/server";
import { EditorialSplit } from "@/components/templates/EditorialSplit";
import { HeroCampaign } from "@/components/templates/HeroCampaign";
import { MoodboardGrid } from "@/components/templates/MoodboardGrid";
import { PromoCard } from "@/components/templates/PromoCard";
import { QuotePost } from "@/components/templates/QuotePost";
import { SpecLayoutRenderer } from "@/components/templates/SpecLayoutRenderer";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { TypographyPost } from "@/components/templates/TypographyPost";
import {
  ChecklistPost,
  MenuCard,
  NoticePost,
  PhotoPost,
  ProofPost,
  SlotsBoard,
  TreatmentSpotlight,
  VoucherCard,
} from "@/components/templates/BeautyPurposeLayouts";
import type { CreativeRowForToggled, ToggledFieldsV1 } from "@/lib/toggledFields";
import { mergeToggledFieldsFromCreative, resolveToggledMarkers } from "@/lib/toggledFields";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import { parseToggledLayoutSpecV1 } from "@/lib/toggledLayoutSpec";
import { toggledFieldsToTemplateProps } from "@/lib/toggledPreviewProps";
import { parseCreativeAspectFormat, creativeAspectDimensions } from "@/lib/creativeFormat";
import { toggledFormatAdaptationCss } from "@/lib/toggledFormatAdaptation";
import { profileToBrandOverrides, repairBrandContrast } from "@/lib/brandVisualProfile";
import { downtownMuse, editorialLuxury, nightLuxe, studioMinimal } from "@/themes";
import type { BrandOverrides, GeneratedThemeCache, HeadingStyle } from "@/types/brandTheme";
import type {
  TemplateContentProps,
  Theme,
} from "@/types/theme";

const THEME_MAP: Record<ToggledThemeId, Theme> = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
  "editorial-luxury": editorialLuxury,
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

/** Convert a cached generated theme into BrandOverrides for renderToggledDocument. */
export function generatedThemeToBrandOverrides(
  cache: GeneratedThemeCache | unknown,
  options?: { fallbackFont?: string; harmonizeImagesEnabled?: boolean },
): BrandOverrides | null {
  return profileToBrandOverrides(cache, options);
}

/**
 * Overlays brand colours, font, and Phase 2 theme tokens onto a preset theme.
 * Fields not present in overrides retain their preset values.
 */
function applyBrandOverrides(base: Theme, overrides: BrandOverrides | undefined): Theme {
  if (!overrides) return base;
  if (!Object.values(overrides).some((v) => v !== undefined)) return base;

  const safeOverrides = repairBrandContrast(overrides);
  const theme = { ...base };

  // Structural colours
  if (safeOverrides.backgroundColor) theme.background = safeOverrides.backgroundColor;
  if (safeOverrides.textColor) theme.text = safeOverrides.textColor;
  if (safeOverrides.mutedTextColor) theme.mutedText = safeOverrides.mutedTextColor;
  if (safeOverrides.surfaceColor) {
    theme.surface = safeOverrides.surfaceColor;
    theme.splitTextPanelBg = safeOverrides.surfaceColor;
    theme.promoCardBackground = safeOverrides.surfaceColor;
  }
  if (safeOverrides.borderColor) theme.border = safeOverrides.borderColor;

  // Accent: Phase 2 accentColor takes precedence over Phase 1 primaryColor
  const accent = safeOverrides.accentColor || safeOverrides.primaryColor;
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
  if (safeOverrides.heroOverlay) theme.heroOverlay = safeOverrides.heroOverlay;
  if (safeOverrides.promoVariant) theme.promoVariant = safeOverrides.promoVariant;
  if (safeOverrides.ctaRadiusClass) theme.ctaRadiusClass = safeOverrides.ctaRadiusClass;
  if (safeOverrides.radiusCard) {
    theme.radiusCard = safeOverrides.radiusCard;
    const outerPx = parseFloat(safeOverrides.radiusCard);
    if (!isNaN(outerPx)) {
      theme.radiusInner = `${Math.max(0, outerPx - 8)}px`;
    }
  }
  if (safeOverrides.innerSpacing !== undefined) {
    theme.spacing = { ...theme.spacing, inner: safeOverrides.innerSpacing };
  }
  if (safeOverrides.density === "airy") {
    theme.spacing = { outer: Math.max(theme.spacing.outer, 18), inner: Math.max(theme.spacing.inner, 26) };
  } else if (safeOverrides.density === "compact") {
    theme.spacing = { outer: Math.min(theme.spacing.outer, 4), inner: Math.min(theme.spacing.inner, 16) };
  }

  // Image treatment from generated cache is opt-in to avoid surprising legacy renders.
  if (
    safeOverrides.harmonizeImagesEnabled === true &&
    (
      safeOverrides.imageBrightness !== undefined ||
      safeOverrides.imageContrast !== undefined ||
      safeOverrides.imageSaturation !== undefined
    )
  ) {
    theme.image = {
      brightness: safeOverrides.imageBrightness ?? base.image.brightness,
      contrast: safeOverrides.imageContrast ?? base.image.contrast,
      saturation: safeOverrides.imageSaturation ?? base.image.saturation,
      blur: base.image.blur,
    };
  }

  // Typography
  if (safeOverrides.fontFamily) theme.fontFamily = safeOverrides.fontFamily;
  if (safeOverrides.headingStyle) {
    theme.headingProps = HEADING_STYLE_PROPS[safeOverrides.headingStyle];
  }

  // Composition
  if (safeOverrides.textAlign) theme.textAlign = safeOverrides.textAlign;
  if (safeOverrides.photoDominance) theme.photoDominance = safeOverrides.photoDominance;
  if (safeOverrides.logoTreatment) theme.logoTreatment = safeOverrides.logoTreatment;
  if (safeOverrides.textCase) theme.textCase = safeOverrides.textCase;
  if (safeOverrides.labelCategory) theme.labelCategory = safeOverrides.labelCategory;
  if (safeOverrides.density) theme.density = safeOverrides.density;
  if (safeOverrides.referenceInfluence) theme.referenceInfluence = safeOverrides.referenceInfluence;
  if (safeOverrides.headingScale) theme.headingScale = safeOverrides.headingScale;
  if (safeOverrides.headingWeight) theme.headingWeight = safeOverrides.headingWeight;
  if (safeOverrides.letterSpacing) theme.letterSpacing = safeOverrides.letterSpacing;
  if (safeOverrides.layoutMood) theme.layoutMood = safeOverrides.layoutMood;
  if (safeOverrides.textPlacement) theme.textPlacement = safeOverrides.textPlacement;
  if (safeOverrides.imageFrameStyle) theme.imageFrameStyle = safeOverrides.imageFrameStyle;
  if (safeOverrides.imageCropStyle) theme.imageCropStyle = safeOverrides.imageCropStyle;
  if (safeOverrides.overlayStrength) theme.overlayStrength = safeOverrides.overlayStrength;
  if (safeOverrides.borderWeight) theme.borderWeight = safeOverrides.borderWeight;
  if (safeOverrides.brandMarkPosition) theme.brandMarkPosition = safeOverrides.brandMarkPosition;
  if (safeOverrides.ctaStyle) theme.ctaStyle = safeOverrides.ctaStyle;
  if (safeOverrides.visualWorldId) theme.visualWorldId = safeOverrides.visualWorldId;
  if (safeOverrides.visualWorldConfidence !== undefined) theme.visualWorldConfidence = safeOverrides.visualWorldConfidence;
  if (safeOverrides.visualWorldNotes) theme.visualWorldNotes = safeOverrides.visualWorldNotes;
  if (safeOverrides.visualWorldTraits) theme.visualWorldTraits = safeOverrides.visualWorldTraits;
  if (safeOverrides.selectedReferenceDirection) theme.selectedReferenceDirection = safeOverrides.selectedReferenceDirection;
  if (safeOverrides.tailwindOverrides) theme.tailwindOverrides = safeOverrides.tailwindOverrides;

  return theme;
}

export function resolveBrandTheme(themeId: ToggledThemeId, overrides?: BrandOverrides): Theme {
  return applyBrandOverrides(THEME_MAP[themeId], overrides);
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

function ToggledSsrChrome({ fields, businessName, theme }: { fields: ToggledFieldsV1; businessName: string; theme: Theme }) {
  const logoTreatment = theme.logoTreatment ?? "subtle";
  const markPosition = theme.brandMarkPosition ?? "top-right";
  const showChrome = logoTreatment !== "hidden" && markPosition !== "none";
  const rawLogoUrl = fields.logoUrl?.trim() ?? "";
  const hasWorkspaceLogo = Boolean(rawLogoUrl);
  const logoUrl = showChrome && fields.showLogo !== false && hasWorkspaceLogo ? rawLogoUrl : "";
  const handle = fields.instagramHandle?.trim().replace(/^@/, "") ?? "";
  const textMark =
    showChrome && !hasWorkspaceLogo && fields.showInstagramHandle !== false
      ? handle
        ? `@${handle}`
        : businessName.trim()
      : "";
  const subtle = logoTreatment !== "visible";
  const isBottom = markPosition.startsWith("bottom");
  const isLeft = markPosition.endsWith("left");
  const markStyle = {
    top: isBottom ? "auto" : 24,
    bottom: isBottom ? 24 : "auto",
    left: isLeft ? 24 : "auto",
    right: isLeft ? "auto" : 24,
  };

  return (
    <div
      data-brand-mark="true"
      className="pointer-events-none absolute z-30 flex flex-col gap-2"
      style={{ ...markStyle, alignItems: isLeft ? "flex-start" : "flex-end", color: theme.text }}
    >
      {logoUrl ? (
        <img
          data-field="logo"
          src={logoUrl}
          alt={businessName.slice(0, 80)}
          className="max-w-[200px]"
          style={{ height: "auto", maxHeight: subtle ? 78 : 120, opacity: subtle ? 0.72 : 1 }}
        />
      ) : (
        <div data-field="logo" style={{ display: "none" }} />
      )}
      {textMark ? (
        <div
          data-field="instagram"
          className="text-[22px] text-white/75"
          style={{ opacity: subtle ? 0.62 : 0.88, color: theme.text }}
        >
          {textMark}
        </div>
      ) : (
        <span data-field="instagram" style={{ display: "none" }} aria-hidden />
      )}
    </div>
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
    case "photo":
      return <PhotoPost {...props} />;
    case "slots":
      return <SlotsBoard {...props} />;
    case "treatment":
      return <TreatmentSpotlight {...props} />;
    case "proof":
      return <ProofPost {...props} />;
    case "checklist":
      return <ChecklistPost {...props} />;
    case "voucher":
      return <VoucherCard {...props} />;
    case "notice":
      return <NoticePost {...props} />;
    case "menu":
      return <MenuCard {...props} />;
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

export function normalizeGoogleFontFamily(raw: unknown): string | null {
  const trimmed = normalizeCssFontFamily(raw);
  if (!trimmed) return null;

  const normalized = trimmed.toLowerCase();
  if (SYSTEM_FONTS.has(normalized) || normalized === "inter") return null;

  return trimmed;
}

function normalizeCssFontFamily(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 120);
  if (!trimmed) return null;
  if (!/^[A-Za-z0-9 +&'.-]+$/.test(trimmed)) return null;
  return trimmed;
}

export function buildFontLinks(brandFontFamily: string | undefined): string {
  const base = `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&display=block" />`;
  const normalized = normalizeGoogleFontFamily(brandFontFamily);
  if (!normalized) return base;
  const encoded = encodeURIComponent(normalized).replace(/%20/g, "+");
  return `${base}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;900&display=block" />`;
}

export function renderToggledDocument(input: ToggledSsrDocumentInput): string {
  const theme = resolveBrandTheme(input.themeId, input.brandOverrides);
  const layoutSpec = parseToggledLayoutSpecV1(input.fields.layoutSpec);
  const frameTheme = layoutSpec
    ? { ...theme, spacing: { ...theme.spacing, outer: 0 } }
    : theme;
  const props = fieldsToTemplateProps(theme, input.fields);
  const businessName = input.businessName?.trim() || "Brand";
  const inner = layoutSpec
    ? <SpecLayoutRenderer theme={theme} fields={input.fields} spec={layoutSpec} businessName={businessName} />
    : renderLayoutInner(theme, input.layoutId, props);
  const chrome = layoutSpec ? null : <ToggledSsrChrome fields={input.fields} businessName={businessName} theme={theme} />;
  const exportSize = {
    width: input.width ?? 1080,
    height: input.height ?? 1350,
  };

  const cardMarkup = renderToStaticMarkup(
    <div data-toggled-layout={input.layoutId} data-toggled-theme={input.themeId} data-toggled-ssr="1">
      <TemplateFrame theme={frameTheme} variant="export" exportOverlay={chrome} exportSize={exportSize}>
        {inner}
      </TemplateFrame>
    </div>,
  );

  const bundledCss =
    input.bundledCss ??
    (typeof __TOGGLED_EXPORT_CSS__ !== "undefined" ? __TOGGLED_EXPORT_CSS__ : "");
  const vis = toggledVisibilityCss(input.fields);
  const formatCss = toggledFormatAdaptationCss(exportSize.width, exportSize.height, input.layoutId);
  const brandFontFamily = normalizeCssFontFamily(input.brandOverrides?.fontFamily) ?? undefined;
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
