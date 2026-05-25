import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingHowItWorks } from "@/components/landing/LandingHowItWorks";
import { LandingWhoItsFor } from "@/components/landing/LandingWhoItsFor";
import { LandingExamples } from "@/components/landing/LandingExamples";
import { LandingPricing } from "@/components/landing/LandingPricing";
import { LandingFooter } from "@/components/landing/LandingFooter";
import "@/styles/landingPage.css";

export default function Landing() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  return (
    <div className="landing-page">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingHowItWorks />
        <LandingWhoItsFor />
        <LandingExamples />
        <LandingPricing />
      </main>
      <LandingFooter />
    </div>
  );
}
