import type { ToggledDemoLayout } from "@/lib/toggledTemplateDemoContent";
import { TOGGLED_DEMO_GRID_IMAGES } from "@/lib/toggledTemplateDemoContent";
import { buildLayoutFamilyPromoPreviewFields } from "@/lib/layoutFamilyPreview";
import { toggledFieldsToTemplateProps } from "@/lib/toggledPreviewProps";
import type { TemplateContentProps } from "@/types/theme";
import type { Theme } from "@/types/theme";

/** Demo copy only — templates stay theme-agnostic. */
export function buildDemoTemplateProps(theme: Theme, layout: ToggledDemoLayout): TemplateContentProps {
  const base: TemplateContentProps = {
    theme,
    image: layout.image,
    images: [...TOGGLED_DEMO_GRID_IMAGES],
  };

  switch (layout.type) {
    case "hero": {
      if (theme.id === "studio-minimal") {
        return { ...base, eyebrow: layout.title, title: "minimal\nneutrals." };
      }
      if (theme.id === "downtown-muse") {
        return { ...base, title: "city\nmuse." };
      }
      return { ...base, title: "AFTER\nDARK", subtitle: layout.title };
    }
    case "split": {
      if (theme.id === "studio-minimal") {
        return { ...base, title: "clean girl BIAB." };
      }
      if (theme.id === "downtown-muse") {
        return { ...base, eyebrow: "Editorial Split", title: "off\nduty", subtitle: layout.subtitle };
      }
      return { ...base, eyebrow: "Editorial Split", title: "night\nluxe", subtitle: layout.subtitle };
    }
    case "type": {
      if (theme.id === "studio-minimal") {
        return { ...base, title: "clean\nsets" };
      }
      if (theme.id === "downtown-muse") {
        return { ...base, title: "stay\ncool" };
      }
      return { ...base, subtitle: "Typography Post", title: "LATE\nNIGHTS" };
    }
    case "grid": {
      const label = theme.id === "downtown-muse" ? theme.name : layout.title;
      return { ...base, title: label, eyebrow: layout.subtitle };
    }
    case "promo": {
      const fields = buildLayoutFamilyPromoPreviewFields(theme.id);
      return toggledFieldsToTemplateProps(theme, fields);
    }
    case "quote": {
      if (theme.id === "studio-minimal") {
        return { ...base, eyebrow: layout.subtitle, title: "clean sets." };
      }
      if (theme.id === "downtown-muse") {
        return { ...base, eyebrow: layout.subtitle, title: "it girl\nenergy" };
      }
      return { ...base, eyebrow: layout.subtitle, title: "expensive\nenergy", subtitle: "Quote Post" };
    }
    default:
      return base;
  }
}
