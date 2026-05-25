import { TOGGLED_DEMO_LAYOUTS } from "@/lib/toggledTemplateDemoContent";
import type { ToggledFieldsV1 } from "@/lib/toggledFields";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";

/** Layout shown in Brand DNA layout-family picker (same for all vibes). */
export const LAYOUT_FAMILY_PICKER_LAYOUT: ToggledLayoutId = "promo";

const BASE_VISIBILITY: Pick<
  ToggledFieldsV1,
  "showHeader" | "showDescription" | "showCta" | "showLogo" | "showInstagramHandle"
> = {
  showHeader: true,
  showDescription: true,
  showCta: true,
  showLogo: false,
  showInstagramHandle: false,
};

function demoImageForLayout(layout: ToggledLayoutId): string {
  return TOGGLED_DEMO_LAYOUTS.find((entry) => entry.type === layout)?.image ?? TOGGLED_DEMO_LAYOUTS[0]!.image;
}

/** Canonical demo fields per vibe for the layout-family picker. */
export function buildLayoutFamilyPreviewFields(themeId: ToggledThemeId): ToggledFieldsV1 {
  if (LAYOUT_FAMILY_PICKER_LAYOUT === "promo") {
    return buildLayoutFamilyPromoPreviewFields(themeId);
  }

  const layout = LAYOUT_FAMILY_PICKER_LAYOUT;
  const image = demoImageForLayout(layout);
  const heroMeta = TOGGLED_DEMO_LAYOUTS.find((entry) => entry.type === "hero");

  switch (layout) {
    case "hero":
      switch (themeId) {
        case "studio-minimal":
          return {
            ...BASE_VISIBILITY,
            eyebrow: heroMeta?.title ?? "Hero Campaign",
            title: "minimal\nneutrals.",
            image,
          };
        case "downtown-muse":
          return {
            ...BASE_VISIBILITY,
            title: "city\nmuse.",
            image,
          };
        case "night-luxe":
          return {
            ...BASE_VISIBILITY,
            title: "AFTER\nDARK",
            subtitle: heroMeta?.subtitle ?? "seasonal campaign launch",
            image,
          };
        default:
          return {
            ...BASE_VISIBILITY,
            eyebrow: heroMeta?.title ?? "Hero Campaign",
            title: "minimal\nneutrals.",
            image,
          };
      }
    default:
      return { ...BASE_VISIBILITY, title: "Preview", image };
  }
}

/** Promo demo fields — used by Feed Preview / onboarding demo slots. */
export function buildLayoutFamilyPromoPreviewFields(themeId: ToggledThemeId): ToggledFieldsV1 {
  const image = demoImageForLayout("promo");

  switch (themeId) {
    case "studio-minimal":
      return {
        ...BASE_VISIBILITY,
        title: "£10 off.",
        cta: "Book Appointment",
        image,
      };
    case "downtown-muse":
      return {
        ...BASE_VISIBILITY,
        eyebrow: "Promo Card",
        title: "new\ndrop",
        cta: "View Set",
        image,
      };
    case "night-luxe":
      return {
        ...BASE_VISIBILITY,
        eyebrow: "Promo Card",
        title: "£20\nOFF",
        subtitle: "luxury nail appointments booked before friday.",
        meta: "Exclusive",
        cta: "Reserve",
        image,
      };
    default:
      return {
        ...BASE_VISIBILITY,
        title: "£10 off.",
        cta: "Book Appointment",
        image,
      };
  }
}
