import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { HERO, LANDING_SIGNUP_HREF } from "@/config/landingContent";
import { LandingPhoneMockup } from "./LandingPhoneMockup";

export function LandingHero() {
  const { creative } = HERO;

  return (
    <section className="lp-section lp-section-dark lp-hero">
      <div className="lp-container">
        <div className="lp-hero-grid">
          <div>
            <h1 className="lp-hero-headline">{HERO.headline}</h1>
            <p className="lp-hero-sub">{HERO.subheadline}</p>
            <Button variant="gradient" size="lg" className="text-[#3d3b47]" asChild>
              <Link to={LANDING_SIGNUP_HREF}>{HERO.cta}</Link>
            </Button>
          </div>
          <LandingPhoneMockup
            presetId={creative.presetId}
            title={creative.title}
            imageUrl={creative.imageUrl}
            layoutStyle={creative.layoutStyle}
            size="hero"
          />
        </div>
      </div>
    </section>
  );
}
