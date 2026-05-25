import { useEffect, useRef, useState } from "react";
import { HeroCampaign } from "@/components/templates/HeroCampaign";
import { EditorialSplit } from "@/components/templates/EditorialSplit";
import { MoodboardGrid } from "@/components/templates/MoodboardGrid";
import { PromoCard } from "@/components/templates/PromoCard";
import { QuotePost } from "@/components/templates/QuotePost";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { TypographyPost } from "@/components/templates/TypographyPost";
import { buildLayoutFamilyPreviewFields, LAYOUT_FAMILY_PICKER_LAYOUT } from "@/lib/layoutFamilyPreview";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import { toggledFieldsToTemplateProps } from "@/lib/toggledPreviewProps";
import { downtownMuse, nightLuxe, studioMinimal } from "@/themes";
import type { TemplateContentProps, Theme } from "@/types/theme";

const EXPORT_W = 1080;
const EXPORT_H = 1350;

const THEME_MAP: Record<ToggledThemeId, Theme> = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
};

function renderLayoutInner(layout: ToggledLayoutId, props: TemplateContentProps) {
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
    default:
      return <HeroCampaign {...props} />;
  }
}

/** Layout-family picker preview at export scale — same components + fields as toggled SSR. */
export function LayoutFamilyPreview({ themeId }: { themeId: ToggledThemeId }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / EXPORT_W);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const theme = THEME_MAP[themeId];
  const fields = buildLayoutFamilyPreviewFields(themeId);
  const props = toggledFieldsToTemplateProps(theme, fields);

  return (
    <div ref={containerRef} className="bdp-layout-preview-canvas">
      {scale > 0 ? (
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{
            width: EXPORT_W,
            height: EXPORT_H,
            transform: `scale(${scale})`,
          }}
        >
          <TemplateFrame theme={theme} variant="export">
            {renderLayoutInner(LAYOUT_FAMILY_PICKER_LAYOUT, props)}
          </TemplateFrame>
        </div>
      ) : null}
    </div>
  );
}
