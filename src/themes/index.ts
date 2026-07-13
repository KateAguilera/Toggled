import type { Theme } from "@/types/theme";
import { downtownMuse } from "./downtownMuse";
import { editorialLuxury } from "./editorialLuxury";
import { nightLuxe } from "./nightLuxe";
import { studioMinimal } from "./studioMinimal";

export { downtownMuse, editorialLuxury, nightLuxe, studioMinimal };

export const THEMES: Theme[] = [studioMinimal, downtownMuse, nightLuxe, editorialLuxury];

export type LayoutFamilySlug = "editorial-minimal" | "cool-girl" | "bold-promo" | "editorial-luxury";

const LAYOUT_FAMILY_TO_THEME: Record<LayoutFamilySlug, Theme> = {
  "editorial-minimal": studioMinimal,
  "cool-girl": downtownMuse,
  "bold-promo": nightLuxe,
  "editorial-luxury": editorialLuxury,
};

export function themeForLayoutFamily(slug: string | null | undefined): Theme {
  if (slug && slug in LAYOUT_FAMILY_TO_THEME) {
    return LAYOUT_FAMILY_TO_THEME[slug as LayoutFamilySlug];
  }
  return studioMinimal;
}

export function layoutFamilyToThemeId(slug: string | null | undefined): Theme["id"] {
  return themeForLayoutFamily(slug).id;
}
