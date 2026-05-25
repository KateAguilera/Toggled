import type { CampaignLayoutStyle } from "@/lib/campaignVisualWorld";
import {
  getLayoutStyleForCampaign,
  getPreviewImageForCampaign,
  resolveVisualWorld,
} from "@/lib/campaignVisualWorld";
import { LandingPhoneMockup, LandingRecipeCardName } from "./LandingPhoneMockup";

export interface LandingRecipeCardProps {
  presetId: string;
  title: string;
  imageUrl?: string;
  layoutStyle?: CampaignLayoutStyle;
}

export function LandingRecipeCard({
  presetId,
  title,
  imageUrl,
  layoutStyle,
}: LandingRecipeCardProps) {
  const world = resolveVisualWorld(presetId, title);
  const thumb = imageUrl ?? getPreviewImageForCampaign(presetId, title);
  const layout = layoutStyle ?? getLayoutStyleForCampaign(presetId, title);

  return (
    <article className="lp-recipe-card" aria-label={title}>
      <div className="lp-recipe-visual" style={{ background: world.cardVisualBg }}>
        <div className="lp-recipe-phone-wrap">
          <LandingPhoneMockup
            presetId={presetId}
            title={title}
            imageUrl={thumb ?? undefined}
            layoutStyle={layout}
            size="card"
          />
        </div>
        <LandingRecipeCardName title={title} tone={world.cardNameTone} />
      </div>
    </article>
  );
}
