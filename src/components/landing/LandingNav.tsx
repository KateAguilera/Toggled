import { Link } from "react-router-dom";
import { ToggledWordmark } from "@/components/ToggledWordmark";

export function LandingNav() {
  return (
    <header className="lp-nav">
      <div className="lp-nav-inner">
        <Link to="/" aria-label="Toggled home">
          <ToggledWordmark size="md" className="!text-[#dddcdd]" />
        </Link>
        <Link to="/auth" className="lp-nav-login">
          Log in
        </Link>
      </div>
    </header>
  );
}
