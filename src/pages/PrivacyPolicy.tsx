import { Link } from "react-router-dom";
import { ToggledWordmark } from "@/components/ToggledWordmark";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#1c1b21] text-[#dddcdd] flex flex-col items-center justify-center gap-6 px-4">
      <ToggledWordmark size="lg" className="!text-[#dddcdd]" />
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold font-['Britanica',sans-serif] mb-3">Privacy policy</h1>
        <p className="text-sm text-[#a6a3b1] leading-relaxed">
          Our privacy policy is coming soon. Contact us if you have any questions about how we handle
          your data.
        </p>
        <Link
          to="/"
          className="inline-block mt-6 text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
