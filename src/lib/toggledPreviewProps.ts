import type { ToggledFieldsV1 } from "@/lib/toggledFields";
import type { TemplateContentProps, Theme } from "@/types/theme";

export const TOGGLED_TEMPLATE_FALLBACK_IMAGE =
  "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2";

function compactImageUrls(value: ToggledFieldsV1["images"]): string[] {
  return (value ?? [])
    .map((item) => item.trim())
    .filter(Boolean);
}

function fitTemplateText(value: string | undefined, max: number): string | undefined {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  if (text.length <= max) return text;
  const clipped = text.slice(0, Math.max(0, max - 3)).replace(/\s+\S*$/, "").trim();
  return `${clipped || text.slice(0, Math.max(0, max - 3)).trim()}...`;
}

/** Map canonical toggled_fields → template component props (shared by SSR and in-app previews). */
export function toggledFieldsToTemplateProps(theme: Theme, fields: ToggledFieldsV1): TemplateContentProps {
  const images = compactImageUrls(fields.images);
  const image = fields.image?.trim() || images[0] || TOGGLED_TEMPLATE_FALLBACK_IMAGE;
  const resolvedImages = images.length > 0 ? images : [image];

  return {
    theme,
    title: fitTemplateText(fields.title, 58),
    subtitle: fitTemplateText(fields.subtitle, 132),
    eyebrow: fitTemplateText(fields.eyebrow, 42),
    cta: fitTemplateText(fields.cta, 28),
    visualRecipeId: fields.visualRecipeId,
    meta: fields.meta,
    image,
    images: resolvedImages,
  };
}
