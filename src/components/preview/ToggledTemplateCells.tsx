import { useEffect, useRef, useState } from "react";
import type { ToggledDemoLayout } from "@/lib/toggledTemplateDemoContent";
import { TOGGLED_DEMO_LAYOUTS } from "@/lib/toggledTemplateDemoContent";
import { buildDemoTemplateProps } from "@/lib/toggledTemplateDemoSlots";
import type { ToggledLayoutId } from "@/lib/toggledLayoutRegistry";
import { cn } from "@/lib/utils";
import type { TemplateContentProps, Theme } from "@/types/theme";
import { EditorialSplit } from "@/components/templates/EditorialSplit";
import { HeroCampaign } from "@/components/templates/HeroCampaign";
import { MoodboardGrid } from "@/components/templates/MoodboardGrid";
import { PromoCard } from "@/components/templates/PromoCard";
import { QuotePost } from "@/components/templates/QuotePost";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { TypographyPost } from "@/components/templates/TypographyPost";
import {
  ChecklistPost,
  MenuCard,
  NoticePost,
  PhotoPost,
  ProofPost,
  SlotsBoard,
  TreatmentSpotlight,
  VoucherCard,
} from "@/components/templates/BeautyPurposeLayouts";

const EXPORT_W = 1080;
const EXPORT_H = 1350;

/** Shared layout inner for SSR previews, demo cells, and editor layout switcher. */
export function renderToggledLayoutInner(layout: ToggledLayoutId, props: TemplateContentProps) {
  switch (layout) {
    case "hero":
      return <HeroCampaign {...props} />;
    case "split":
      return <EditorialSplit {...props} />;
    case "type":
      return <TypographyPost {...props} />;
    case "grid":
      return <MoodboardGrid {...props} />;
    case "promo":
      return <PromoCard {...props} />;
    case "quote":
      return <QuotePost {...props} />;
    case "photo":
      return <PhotoPost {...props} />;
    case "slots":
      return <SlotsBoard {...props} />;
    case "treatment":
      return <TreatmentSpotlight {...props} />;
    case "proof":
      return <ProofPost {...props} />;
    case "checklist":
      return <ChecklistPost {...props} />;
    case "voucher":
      return <VoucherCard {...props} />;
    case "notice":
      return <NoticePost {...props} />;
    case "menu":
      return <MenuCard {...props} />;
    default:
      return <HeroCampaign {...props} />;
  }
}

export function ScaledToggledTemplateCell({
  layout,
  theme,
  templateProps,
}: {
  layout: ToggledDemoLayout;
  theme: Theme;
  templateProps?: Partial<TemplateContentProps>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerW, setContainerW] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setContainerW(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = containerW > 0 ? containerW / EXPORT_W : 0;
  const displayHeight = containerW > 0 ? EXPORT_H * scale : 0;

  const props = { ...buildDemoTemplateProps(theme, layout), ...templateProps };
  const inner = renderToggledLayoutInner(layout.type, props);

  return (
    <div ref={containerRef} style={{ width: "100%", height: displayHeight, overflow: "hidden", position: "relative" }}>
      {containerW > 0 && (
        <div style={{ width: EXPORT_W, height: EXPORT_H, transform: `scale(${scale})`, transformOrigin: "top left", position: "absolute", top: 0, left: 0 }}>
          <TemplateFrame theme={theme} variant="export">
            {inner}
          </TemplateFrame>
        </div>
      )}
    </div>
  );
}

export function ToggledTemplateCell({
  layout,
  theme,
  className,
  templateProps,
}: {
  layout: ToggledDemoLayout;
  theme: Theme;
  className?: string;
  templateProps?: Partial<TemplateContentProps>;
}) {
  const props = { ...buildDemoTemplateProps(theme, layout), ...templateProps };
  const inner = renderToggledLayoutInner(layout.type, props);

  return (
    <TemplateFrame theme={theme} className={className}>
      {inner}
    </TemplateFrame>
  );
}

/** Single hero layout preview for onboarding brand-family cards. */
export function BrandFamilyPreview({ theme, className }: { theme: Theme; className?: string }) {
  const heroLayout = TOGGLED_DEMO_LAYOUTS[0];
  if (!heroLayout) return null;
  return (
    <div className={cn("overflow-hidden", className)}>
      <ScaledToggledTemplateCell layout={heroLayout} theme={theme} />
    </div>
  );
}

/** Horizontal strip of all six layouts for a single vibe (e.g. onboarding cards). */
export function ToggledTemplateDeck({ theme, className }: { theme: Theme; className?: string }) {
  return (
    <div className={cn(className)}>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {TOGGLED_DEMO_LAYOUTS.map((layout) => (
          <div key={layout.type} className="w-[min(72vw,200px)] shrink-0 snap-start">
            <ToggledTemplateCell layout={layout} theme={theme} />
          </div>
        ))}
      </div>
    </div>
  );
}
