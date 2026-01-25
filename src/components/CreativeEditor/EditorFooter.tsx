import React from "react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { Maximize2 } from "lucide-react";

type FooterItem = {
  id: string;
  isActive: boolean;
  onSelect: () => void;
  thumbnail: React.ReactNode;
  label?: string;
};

interface EditorFooterProps {
  zoom: number;
  onZoomChange: (value: number) => void;
  /** The zoom level that fits the canvas to the viewport */
  fitZoom?: number;
  items: FooterItem[];
  activeIndex: number;
  total: number;
  minZoom?: number;
  maxZoom?: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export function EditorFooter({
  zoom,
  onZoomChange,
  fitZoom,
  items,
  activeIndex,
  total,
  minZoom = 0.1,
  maxZoom = 3,
}: EditorFooterProps) {
  const { state, isMobile } = useSidebar();
  const sidebarExpanded = !isMobile && state === "expanded";
  const controlsBarHeightPx = 52;

  const displayActive =
    total > 0 ? Math.min(Math.max(activeIndex, 0) + 1, total) : 0;

  const handleZoomDelta = (delta: number) => {
    const next = clamp(
      Math.round((zoom + delta) * 100) / 100,
      minZoom,
      maxZoom
    );
    onZoomChange(next);
  };

  const handleZoomChange = (value: number) => {
    onZoomChange(clamp(value, minZoom, maxZoom));
  };

  const handleFitToScreen = () => {
    if (fitZoom !== undefined) {
      onZoomChange(fitZoom);
    }
  };

  const leftInset = sidebarExpanded ? "var(--sidebar-width)" : "0px";

  return (
    <>
      {/* Pages strip (allowed to be covered by the editor overlay panel) */}
      <div
        className="fixed right-0 z-30 border-t border-border/80 bg-card/80 shadow-[var(--shadow-soft)] backdrop-blur supports-[backdrop-filter]:backdrop-blur-lg"
        style={{
          left: leftInset,
          bottom: `calc(${controlsBarHeightPx}px + env(safe-area-inset-bottom))`,
        }}
      >
        <div className="mx-auto flex w-full max-w-6xl justify-center px-4 py-3">
          <div className="flex items-center justify-center gap-3 overflow-x-auto max-w-full">
            {items.map((item, idx) => (
              <button
                key={item.id}
                className={`relative flex-none w-20 h-20 rounded-lg border transition-all overflow-hidden ${
                  item.isActive
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/60"
                }`}
                onClick={item.onSelect}
                aria-label={item.label ?? `Page ${idx + 1}`}
                type="button"
              >
                <div className="absolute top-1 left-1 z-10 text-xs font-semibold text-foreground bg-white/85 rounded px-1">
                  {idx + 1}
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                  <div className="scale-[0.045] origin-center">{item.thumbnail}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom controls bar (must stay visible above everything) */}
      <div
        className="fixed bottom-0 right-0 z-50 border-t border-border/80 bg-card/95 shadow-[var(--shadow-soft)] backdrop-blur supports-[backdrop-filter]:backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
        style={{
          left: leftInset,
          minHeight: `${controlsBarHeightPx}px`,
        }}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Pages</span>
            <span className="font-semibold">
              {displayActive}/{Math.max(total, 1)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleZoomDelta(-0.05)}
              aria-label="Zoom out"
            >
              −
            </Button>
            <input
              type="range"
              min={Math.round(minZoom * 100)}
              max={Math.round(maxZoom * 100)}
              value={Math.round(zoom * 100)}
              onChange={(e) => handleZoomChange(Number(e.target.value) / 100)}
              className="w-40 accent-primary"
              aria-label="Zoom"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleZoomDelta(0.05)}
              aria-label="Zoom in"
            >
              +
            </Button>
            <span className="w-14 text-right text-sm text-muted-foreground tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            {fitZoom !== undefined && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleFitToScreen}
                aria-label="Fit to screen"
                className="gap-1.5 ml-2"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fit</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

