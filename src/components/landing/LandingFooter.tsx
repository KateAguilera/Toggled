import { Link } from "react-router-dom";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { FOOTER } from "@/config/landingContent";

export function LandingFooter() {
  return (
    <footer className="lp-section lp-section-dark lp-footer">
      <div className="lp-container">
        <div className="lp-footer-inner">
          <ToggledWordmark size="md" className="!text-[#dddcdd]" />
          <nav className="lp-footer-links" aria-label="Legal">
            <Link to="/privacy" className="lp-footer-link">
              Privacy policy
            </Link>
            <Link to="/terms" className="lp-footer-link">
              Terms of service
            </Link>
          </nav>
          <p className="lp-footer-tagline">{FOOTER.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
