import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { renderToggledLayoutInner } from "@/components/preview/ToggledTemplateCells";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import type { ToggledFieldsV1 } from "@/lib/toggledFields";
import {
  TOGGLED_LAYOUT_IDS,
  toggledLayoutLabel,
  type ToggledLayoutId,
} from "@/lib/toggledLayoutRegistry";
import { toggledFieldsToTemplateProps } from "@/lib/toggledPreviewProps";
import type { Theme } from "@/types/theme";

const EXPORT_W = 1080;
const EXPORT_H = 1350;
const THUMB_SCROLL_STEP = 80;

function LayoutThumbPreview({
  layout,
  theme,
  fields,
}: {
  layout: ToggledLayoutId;
  theme: Theme;
  fields: ToggledFieldsV1;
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
  const props = toggledFieldsToTemplateProps(theme, fields);
  const inner = renderToggledLayoutInner(layout, props);

  return (
    <div
      ref={containerRef}
      className="cep-layout-thumb-preview"
      style={{ width: "100%", height: displayHeight, overflow: "hidden", position: "relative" }}
    >
      {containerW > 0 && (
        <div
          style={{
            width: EXPORT_W,
            height: EXPORT_H,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "absolute",
            top: 0,
            left: 0,
            pointerEvents: "none",
          }}
        >
          <TemplateFrame theme={theme} variant="export">
            {inner}
          </TemplateFrame>
        </div>
      )}
    </div>
  );
}

export function ToggledLayoutSwitcher({
  currentLayout,
  theme,
  fieldsByLayout,
  onSelect,
  busy = false,
  sectionOpen = true,
}: {
  currentLayout: ToggledLayoutId;
  theme: Theme;
  fieldsByLayout: Record<ToggledLayoutId, ToggledFieldsV1>;
  onSelect: (layout: ToggledLayoutId) => void;
  busy?: boolean;
  /** When the Layout accordion opens, re-measure scroll bounds. */
  sectionOpen?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const measure = () => requestAnimationFrame(updateScrollButtons);

    measure();
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) measure();
      },
      { threshold: 0.01 },
    );
    io.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollButtons);
      ro.disconnect();
      io.disconnect();
    };
  }, [updateScrollButtons, fieldsByLayout, currentLayout, sectionOpen]);

  useEffect(() => {
    if (!sectionOpen) return;
    const t = setTimeout(() => updateScrollButtons(), 220);
    return () => clearTimeout(t);
  }, [sectionOpen, updateScrollButtons]);

  const scrollThumbs = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const firstThumb = el.querySelector<HTMLElement>(".cep-layout-thumb");
    const gap = 8;
    const step = firstThumb ? firstThumb.offsetWidth + gap : THUMB_SCROLL_STEP;
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div>
      <p className="cep-tog-lbl mb-2">Switch layout (content stays the same).</p>
      <div className="cep-layout-switcher-wrap">
        <button
          type="button"
          className="cep-layout-scroll-btn cep-layout-scroll-btn-left"
          aria-label="Scroll layouts left"
          disabled={!canScrollLeft}
          onClick={() => scrollThumbs(-1)}
        >
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        </button>
        <div
          ref={scrollRef}
          className="cep-layout-switcher-row"
          role="listbox"
          aria-label="Layout templates"
        >
          {TOGGLED_LAYOUT_IDS.map((layout) => {
            const label = toggledLayoutLabel(layout);
            const selected = layout === currentLayout;
            return (
              <button
                key={layout}
                type="button"
                role="option"
                aria-selected={selected}
                aria-label={label}
                title={label}
                disabled={busy}
                className={`cep-layout-thumb ${selected ? "cep-on" : ""}`}
                onClick={() => onSelect(layout)}
              >
                <LayoutThumbPreview layout={layout} theme={theme} fields={fieldsByLayout[layout]} />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="cep-layout-scroll-btn cep-layout-scroll-btn-right"
          aria-label="Scroll layouts right"
          disabled={!canScrollRight}
          onClick={() => scrollThumbs(1)}
        >
          <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
