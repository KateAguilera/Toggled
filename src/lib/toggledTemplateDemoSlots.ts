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
    case "photo":
      return {
        ...base,
        eyebrow: "Recent work",
        title: "BIAB refresh",
        subtitle: "Soft nude finish with a clean chrome detail.",
        cta: "Book similar",
      };
    case "slots":
      return {
        ...base,
        eyebrow: "Open appointments",
        title: "Slots this week",
        subtitle: "Tuesday 2pm, Thursday 10am, Friday 4pm",
        cta: "Book a slot",
      };
    case "treatment":
      return {
        ...base,
        eyebrow: "Treatment spotlight",
        title: "Gel toes",
        subtitle: "Holiday-ready, glossy finish, low maintenance",
        cta: "Book the service",
      };
    case "proof":
      return {
        ...base,
        eyebrow: "Client result",
        title: "Short nails to BIAB growth",
        subtitle: "Four appointments of consistent care.",
        cta: "Book similar",
      };
    case "checklist":
      return {
        ...base,
        eyebrow: "Holiday prep",
        title: "Before you fly",
        subtitle: "BIAB refresh, Gel toes, Brows, Lashes",
        cta: "Save the list",
      };
    case "voucher":
      return {
        ...base,
        eyebrow: "Gift voucher",
        title: "Christmas beauty voucher",
        subtitle: "An easy gift for the person who never books themselves.",
        cta: "Buy a voucher",
      };
    case "notice":
      return {
        ...base,
        eyebrow: "Client update",
        title: "A small price update",
        subtitle: "New pricing starts from 1 September. Thank you for supporting my work.",
        cta: "Read the update",
      };
    case "menu":
      return {
        ...base,
        eyebrow: "Service menu",
        title: "Holiday prep menu",
        subtitle: "BIAB refresh, Gel toes, Brow tidy, Nail art add-on",
        cta: "Choose your service",
      };
    default:
      return base;
  }
}
