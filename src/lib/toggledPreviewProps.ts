import type { ToggledFieldsV1 } from "@/lib/toggledFields";
import type { TemplateContentProps, Theme } from "@/types/theme";

/** Map canonical toggled_fields → template component props (shared by SSR and in-app previews). */
export function toggledFieldsToTemplateProps(theme: Theme, fields: ToggledFieldsV1): TemplateContentProps {
  return {
    theme,
    title: fields.title,
    subtitle: fields.subtitle,
    eyebrow: fields.eyebrow,
    cta: fields.cta,
    meta: fields.meta,
    image: fields.image ?? undefined,
    images: fields.images,
  };
}
