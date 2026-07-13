import { ImageIcon } from "lucide-react";
import {
  AI_HTML_IFRAME_SANDBOX,
  aiHtmlIsControlledV1Shell,
  buildAiHtmlSrcDoc,
} from "@/lib/buildAiHtmlSrcDoc";
import { creativeAspectDimensions, parseCreativeAspectFormat } from "@/lib/creativeFormat";
import { parseLayerStyleOverrides } from "@/lib/layerStyleOverrides";
import {
  parseToggledLayoutIdFromHtml,
  type ToggledLayoutId,
} from "@/lib/toggledLayoutRegistry";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type CreativeThumbSource = Pick<
  Database["public"]["Tables"]["creatives"]["Row"],
  | "ai_image_url"
  | "ai_html"
  | "background_image_url"
  | "aspect_ratio"
  | "show_header"
  | "show_description"
  | "show_cta"
  | "show_instagram_handle"
  | "show_logo"
  | "header_color"
  | "description_color"
  | "cta_text_color"
  | "header_text"
  | "description_text"
  | "cta_text"
  | "intro_text"
  | "content_text"
  | "label_text"
  | "layer_style_overrides"
  | "toggled_layout_id"
>;

const DEFAULT_LOGO_SCALE_PCT = 100;

type CreativeAiHtmlThumbProps = {
  creative: CreativeThumbSource;
  displayWidth?: number;
  displayHeight?: number;
  className?: string;
};

export function CreativeAiHtmlThumb({
  creative,
  displayWidth = 48,
  displayHeight = 60,
  className,
}: CreativeAiHtmlThumbProps) {
  if (creative.ai_image_url) {
    return (
      <img
        src={creative.ai_image_url}
        alt=""
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  // Review displays ai_html as a replaceable render cache. Canonical Toggled
  // edits invalidate and rebuild it from toggled_fields before this component.
  const aiRaw = creative.ai_html;
  if (typeof aiRaw !== "string" || aiRaw.trim() === "") {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted",
          className,
        )}
      >
        <ImageIcon className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  }

  const isToggledSsrRaw = /\bdata-toggled-ssr\s*=/i.test(aiRaw);
  const applySavedTextColors =
    (!aiHtmlIsControlledV1Shell(aiRaw) && !isToggledSsrRaw) ||
    parseLayerStyleOverrides(creative.layer_style_overrides).aiHtml?.userTextColors === true;

  const thumbDims = creativeAspectDimensions(
    parseCreativeAspectFormat(creative.aspect_ratio),
  );
  const toggledFromDb = creative.toggled_layout_id?.trim().toLowerCase();
  const thumbLayout: ToggledLayoutId | null =
    toggledFromDb && ["hero", "split", "type", "grid", "promo", "quote"].includes(toggledFromDb)
      ? (toggledFromDb as ToggledLayoutId)
      : parseToggledLayoutIdFromHtml(aiRaw);

  const srcDoc = buildAiHtmlSrcDoc({
    rawHtml: aiRaw,
    heroUrl: creative.background_image_url ?? null,
    showHeadline: creative.show_header ?? true,
    showSubheading: creative.show_description ?? true,
    showCta: creative.show_cta ?? true,
    showInstagram: creative.show_instagram_handle ?? true,
    showLogo: creative.show_logo ?? true,
    logoScalePct: DEFAULT_LOGO_SCALE_PCT,
    textColors: {
      headline: creative.header_color ?? "#111111",
      subheading: creative.description_color ?? "#111111",
      cta: creative.cta_text_color ?? "#111111",
    },
    applySavedTextColors,
    artboardSize: thumbDims,
    toggledLayoutId: thumbLayout,
    plainTextFields: {
      headline: String(creative.header_text ?? ""),
      subheading: String(creative.description_text ?? ""),
      cta: String(creative.cta_text ?? ""),
      intro_text: String(creative.intro_text ?? ""),
      content_text: String(creative.content_text ?? ""),
      label_text: String(creative.label_text ?? ""),
    },
  });

  const scale = Math.min(displayWidth / thumbDims.width, displayHeight / thumbDims.height);

  return (
    <div
      className={cn("relative overflow-hidden bg-muted", className)}
      style={{ width: displayWidth, height: displayHeight }}
    >
      <iframe
        srcDoc={srcDoc}
        title="Post preview"
        sandbox={AI_HTML_IFRAME_SANDBOX}
        tabIndex={-1}
        style={{
          width: thumbDims.width,
          height: thumbDims.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          border: "none",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
