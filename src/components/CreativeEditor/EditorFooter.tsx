import React from "react";

type FooterItem = {
  id: string;
  isActive: boolean;
  onSelect: () => void;
  thumbnail: React.ReactNode;
  label?: string;
};

interface EditorFooterProps {
  items: FooterItem[];
  activeIndex: number;
  total: number;
}

export function EditorFooter({
  items,
  activeIndex,
  total,
}: EditorFooterProps) {
  const displayActive =
    total > 0 ? Math.min(Math.max(activeIndex, 0) + 1, total) : 0;

  return (
    <div className="border-t border-border bg-card">
      {/* Pages strip */}
      <div className="flex justify-center px-4 py-3">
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
              <div className="absolute top-1 left-1 z-10 text-xs font-semibold text-foreground bg-card/85 rounded px-1">
                {idx + 1}
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                <div className="scale-[0.045] origin-center">{item.thumbnail}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Page counter */}
      <div className="flex items-center justify-center gap-4 border-t border-border/50 px-4 py-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Pages</span>
          <span className="font-semibold">
            {displayActive}/{Math.max(total, 1)}
          </span>
        </div>
      </div>
    </div>
  );
}
