import type { ToggledLayoutId } from "@/lib/toggledLayoutRegistry";
import type { BrandVisualWorldId } from "@/types/theme";

export const VISUAL_RECIPE_IDS = [
  "y2k_magazine_cover_photo",
  "y2k_pixel_promo_card",
  "y2k_inspo_photo_poster",
  "y2k_slot_drop_board",
  "y2k_treatment_zine_card",
  "y2k_notice_panel",
] as const;

export type VisualRecipeId = (typeof VISUAL_RECIPE_IDS)[number];

const Y2K_RECIPES: Partial<Record<ToggledLayoutId, VisualRecipeId>> = {
  photo: "y2k_magazine_cover_photo",
  proof: "y2k_inspo_photo_poster",
  promo: "y2k_pixel_promo_card",
  slots: "y2k_slot_drop_board",
  treatment: "y2k_treatment_zine_card",
  notice: "y2k_notice_panel",
  checklist: "y2k_notice_panel",
  voucher: "y2k_pixel_promo_card",
  menu: "y2k_notice_panel",
};

export function isVisualRecipeId(value: unknown): value is VisualRecipeId {
  return typeof value === "string" && (VISUAL_RECIPE_IDS as readonly string[]).includes(value);
}

export function resolveVisualRecipeId(
  visualWorldId: BrandVisualWorldId | undefined,
  layoutId: ToggledLayoutId,
): VisualRecipeId | undefined {
  if (visualWorldId !== "y2k_webcore") return undefined;
  return Y2K_RECIPES[layoutId];
}
