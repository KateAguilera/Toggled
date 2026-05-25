import type { Theme } from "@/types/theme";
import { downtownMuse } from "./downtownMuse";
import { nightLuxe } from "./nightLuxe";
import { studioMinimal } from "./studioMinimal";

export { downtownMuse, nightLuxe, studioMinimal };

export const THEMES: Theme[] = [studioMinimal, downtownMuse, nightLuxe];

export type LayoutFamilySlug = "editorial-minimal" | "cool-girl" | "bold-promo";

const LAYOUT_FAMILY_TO_THEME: Record<LayoutFamilySlug, Theme> = {
  "editorial-minimal": studioMinimal,
  "cool-girl": downtownMuse,
  "bold-promo": nightLuxe,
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
