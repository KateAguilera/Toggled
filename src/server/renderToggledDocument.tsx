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
};

export function renderToggledDocument(input: ToggledSsrDocumentInput): string {
  const theme = THEME_MAP[input.themeId];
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
  const fontLinks = `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&display=block" />
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${exportSize.width}, height=${exportSize.height}, initial-scale=1" />
  <title>toggled.</title>
  ${fontLinks}
  <style>
    html, body { margin: 0; padding: 0; }
    body { font-family: "Inter", system-ui, -apple-system, sans-serif; }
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
  });
}
