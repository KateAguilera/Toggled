import { WHO_ITS_FOR } from "@/config/landingContent";
import { LandingPhoneMockup } from "./LandingPhoneMockup";

export function LandingWhoItsFor() {
  const { creative } = WHO_ITS_FOR;

  return (
    <section className="lp-section lp-section-dark">
      <div className="lp-container">
        <p className="lp-who-copy">{WHO_ITS_FOR.copy}</p>
        <div className="lp-who-phone-wrap">
          <LandingPhoneMockup
            presetId={creative.presetId}
            title={creative.title}
            imageUrl={creative.imageUrl}
            layoutStyle={creative.layoutStyle}
            size="featured"
            centered
          />
        </div>
      </div>
    </section>
  );
}
