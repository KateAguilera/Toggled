import { EXAMPLE_CREATIVES } from "@/config/landingContent";
import { LandingRecipeCard } from "./LandingRecipeCard";

export function LandingExamples() {
  return (
    <section className="lp-section lp-section-light">
      <div className="lp-container">
        <div className="lp-examples-grid">
          {EXAMPLE_CREATIVES.map((item) => (
            <LandingRecipeCard
              key={item.presetId}
              presetId={item.presetId}
              title={item.title}
              imageUrl={item.imageUrl}
              layoutStyle={item.layoutStyle}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
