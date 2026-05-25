import type { CampaignLayoutStyle } from "@/lib/campaignVisualWorld";
import {
  getLayoutStyleForCampaign,
  getPreviewImageForCampaign,
  resolveVisualWorld,
} from "@/lib/campaignVisualWorld";
import { PhoneMockupScreen } from "@/components/phoneMockup/PhoneMockupScreen";
import { splitTitleTwoLines } from "@/lib/splitTitleTwoLines";
import { cn } from "@/lib/utils";

export type LandingPhoneSize = "hero" | "featured" | "card";

export interface LandingPhoneMockupProps {
  presetId?: string | null;
  title: string;
  imageUrl?: string;
  layoutStyle?: CampaignLayoutStyle;
  handle?: string;
  size?: LandingPhoneSize;
  centered?: boolean;
  className?: string;
}

export function LandingPhoneMockup({
  presetId = null,
  title,
  imageUrl,
  layoutStyle,
  handle = "yourbrand",
  size = "hero",
  centered = false,
  className,
}: LandingPhoneMockupProps) {
  const world = resolveVisualWorld(presetId, title);
  const thumb = imageUrl ?? getPreviewImageForCampaign(presetId, title);
  const layout = layoutStyle ?? getLayoutStyleForCampaign(presetId, title);

  return (
    <div
      className={cn(
        "lp-phone-wrap",
        size === "featured" && "lp-phone-wrap--featured",
        size === "card" && "lp-phone-wrap--card",
        centered && "lp-phone-wrap--centered",
        className,
      )}
      aria-hidden="true"
    >
      <div
        className="lp-phone-outer"
        style={{ background: world.phoneOuter }}
      >
        <div className="lp-phone-scr">
          <PhoneMockupScreen
            world={world}
            headline={title}
            thumb={thumb}
            layoutStyle={layout}
            handle={handle}
            classPrefix="lp"
          />
        </div>
      </div>
    </div>
  );
}

/** Title overlay for recipe-style cards (mirrors ch-card-name). */
export function LandingRecipeCardName({
  title,
  tone,
}: {
  title: string;
  tone: "light" | "dark";
}) {
  const [n1, n2] = splitTitleTwoLines(title);
  return (
    <div className={cn("lp-recipe-name", tone === "dark" && "lp-recipe-name--dark")}>
      {n1}
      {n2 ? (
        <>
          <br />
          {n2}.
        </>
      ) : (
        "."
      )}
    </div>
  );
}
