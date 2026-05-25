import type { Theme } from "@/types/theme";

/**
 * Downtown Muse — editorial B/W + hot pink accent only.
 * QA: tweak `accent`, `heroOverlay`, `typography`, or `image` here; all six templates pick it up via shared components.
 */
export const downtownMuse: Theme = {
  id: "downtown-muse",
  name: "Downtown Muse",
  background: "#FFFFFF",
  text: "#0A0A0A",
  mutedText: "#525252",
  accent: "#FF4FA2",
  surface: "#FFFFFF",
  border: "#E5E5E5",
  heroOverlay: "linear-gradient(to top, rgba(0,0,0,0.52), transparent)",
  quoteOverlay: "rgba(0,0,0,0.4)",
  radiusCard: "28px",
  radiusInner: "20px",
  cardShadow: "0 12px 28px -8px rgba(0, 0, 0, 0.12)",
  borderWidthClass: "border",
  spacing: { outer: 0, inner: 22 },
  image: { brightness: 0.98, contrast: 1.06, saturation: 0.88, blur: 0 },
  typography: {
    display:
      "font-semibold uppercase tracking-[-0.05em] text-4xl leading-[0.92] sm:text-5xl md:text-6xl",
    heading: "font-semibold uppercase tracking-[-0.04em] text-2xl leading-tight sm:text-3xl md:text-4xl",
    body: "text-sm font-normal leading-relaxed text-neutral-600 sm:text-base",
    eyebrow: "text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500",
  },
  headingClass: "font-black uppercase tracking-[-0.06em]",
  bodyClass: "font-medium leading-relaxed",
  eyebrowClass: "uppercase tracking-[0.22em] text-[10px] font-bold",
  quoteClass: "font-semibold uppercase tracking-[-0.06em] leading-[0.9]",
  splitTextPanelBg: "#FFFFFF",
  moodboardLabelBg: "#0A0A0A",
  moodboardLabelText: "#ffffff",
  promoImageOpacity: 0.18,
  promoVariant: "fullbleed",
  promoCardBackground: "#0A0A0A",
  promoTitleColor: "#FF4FA2",
  ctaBackground: "#ffffff",
  ctaText: "#0A0A0A",
  ctaRadiusClass: "rounded-full",
  cta: { enabled: true, className: "text-xs uppercase tracking-[0.2em] px-5 py-3 font-semibold" },
  eyebrowStyle: { className: "text-white" },
  heroBadge: {
    label: "New Drop",
    className:
      "rounded-full border-2 border-black bg-[#FF4FA2] px-[20px] py-[10px] text-[22px] font-semibold uppercase tracking-[0.22em] text-white",
  },
  typographyStripe: null,
  moodboardImageRadius: "16px",
  promoHeaderAccentDot: true,
  promoMetaChip: null,
  promoSubtitleForeground: "rgba(255,255,255,0.62)",
  promoHeaderForeground: "rgba(255,255,255,0.55)",
  quoteForeground: "#ffffff",
  quoteSubtitleForeground: "rgba(255,255,255,0.5)",
  cornerImageBorder: "1px solid rgba(255,255,255,0.35)",
};
