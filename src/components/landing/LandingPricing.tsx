import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LANDING_SIGNUP_HREF, PRICING } from "@/config/landingContent";

export function LandingPricing() {
  return (
    <section className="lp-section lp-section-dark" id="pricing">
      <div className="lp-container">
        <div className="lp-pricing-wrap">
          <h2 className="lp-heading">{PRICING.heading}</h2>
          <p className="lp-pricing-copy">{PRICING.copy}</p>
          <div className="lp-pricing-card">
            <div className="lp-pricing-price">£8.99</div>
            <div className="lp-pricing-label">per month · beta access</div>
            <Button variant="gradient" size="lg" className="w-full text-[#3d3b47]" asChild>
              <Link to={LANDING_SIGNUP_HREF}>{PRICING.cta}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
