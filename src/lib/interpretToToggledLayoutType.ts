import type { InterpretedContentIdea } from "@/types/interpretContentIdea";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";

const FAMILY_TO_THEME: Record<string, ToggledThemeId> = {
  "editorial-minimal": "studio-minimal",
  "cool-girl": "downtown-muse",
  "bold-promo": "night-luxe",
};

/** Maps interpret-ai layout picks to Toggled `layout_type` slug (`toggled:{layout}:{theme}`). */
export function interpretToToggledLayoutType(interpreted: InterpretedContentIdea): string {
  const theme = FAMILY_TO_THEME[interpreted.layout_family] ?? "studio-minimal";
  const layout = templateToToggledLayout(interpreted.layout_family, interpreted.layout_template);
  return `toggled:${layout}:${theme}`;
}

function templateToToggledLayout(
  family: InterpretedContentIdea["layout_family"],
  template: InterpretedContentIdea["layout_template"],
): ToggledLayoutId {
  if (template === "float") {
    return family === "editorial-minimal" ? "type" : "hero";
  }
  if (template === "bottom-strip") return "split";
  if (template === "announcement") {
    return family === "bold-promo" ? "promo" : "type";
  }
  if (template === "duo") return "grid";
  return "hero";
}
