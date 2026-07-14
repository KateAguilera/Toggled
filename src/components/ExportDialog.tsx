import { useState, useCallback, useEffect } from "react";
import { Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { CreativeAiHtmlThumb } from "@/components/CreativeAiHtmlThumb";
import { parseToggledLayoutIdFromHtml, type ToggledLayoutId } from "@/lib/toggledLayoutRegistry";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database["public"]["Tables"]["creatives"]["Row"];

const LAYOUT_LABELS: Record<ToggledLayoutId, string> = {
  hero: "Hero",
  split: "Split",
  type: "Type",
  grid: "Grid",
  promo: "Promo",
  quote: "Quote",
  photo: "Work photo",
  slots: "Slot board",
  treatment: "Treatment",
  proof: "Proof",
  checklist: "Checklist",
  voucher: "Voucher",
  notice: "Notice",
  menu: "Menu",
};

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatives: Creative[];
  onStartExport: (ids: string[]) => void;
  exportInProgress?: boolean;
}

function resolveLayoutLabel(creative: Creative): string | null {
  const fromDb = creative.toggled_layout_id?.trim().toLowerCase();
  if (fromDb && fromDb in LAYOUT_LABELS) {
    return LAYOUT_LABELS[fromDb as ToggledLayoutId];
  }
  const fromHtml = parseToggledLayoutIdFromHtml(
    typeof creative.ai_html === "string" ? creative.ai_html : null,
  );
  return fromHtml ? LAYOUT_LABELS[fromHtml] : null;
}

function getPostTitle(creative: Creative, idx: number): string {
  return (
    creative.header_text?.trim() ||
    creative.caption_text?.trim()?.slice(0, 80) ||
    `Post ${idx + 1}`
  );
}

function getPostSubtitle(creative: Creative): string | null {
  const caption = creative.caption_text?.trim();
  const description = creative.description_text?.trim();
  if (caption && creative.header_text?.trim()) {
    return caption;
  }
  if (description && description !== creative.header_text?.trim()) {
    return description;
  }
  if (caption && !creative.header_text?.trim()) {
    return null;
  }
  return description || null;
}

export function ExportDialog({
  open,
  onOpenChange,
  creatives,
  onStartExport,
  exportInProgress = false,
}: ExportDialogProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(creatives.map((c) => c.id)),
  );

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set(creatives.map((c) => c.id)));
    }
  }, [open, creatives]);

  const allSelected = creatives.length > 0 && selectedIds.size === creatives.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < creatives.length;

  const handleSelectAll = useCallback(
    (checked: boolean | "indeterminate") => {
      if (checked === true) {
        setSelectedIds(new Set(creatives.map((c) => c.id)));
      } else {
        setSelectedIds(new Set());
      }
    },
    [creatives],
  );

  const handleToggle = useCallback((id: string, checked: boolean | "indeterminate") => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked === true) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const handleExport = () => {
    if (selectedIds.size === 0 || exportInProgress) return;
    const ids = creatives.filter((c) => selectedIds.has(c.id)).map((c) => c.id);
    onStartExport(ids);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(85vh,640px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 space-y-1.5 px-6 pt-6 pb-4">
          <DialogTitle>Export posts</DialogTitle>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col px-6">
          <label className="flex shrink-0 cursor-pointer items-center gap-3 border-b border-border py-2 hover:bg-muted/50">
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={handleSelectAll}
            />
            <span className="text-sm font-medium text-foreground">Select all</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {selectedIds.size} / {creatives.length} selected
            </span>
          </label>

          <div className="min-h-0 flex-1 overflow-y-auto py-2">
            <div className="flex flex-col gap-1">
              {creatives.map((creative, idx) => {
                const isChecked = selectedIds.has(creative.id);
                const title = getPostTitle(creative, idx);
                const subtitle = getPostSubtitle(creative);
                const layoutLabel = resolveLayoutLabel(creative);

                return (
                  <label
                    key={creative.id}
                    className="flex cursor-pointer items-start gap-3 rounded-[var(--radius)] px-1 py-2.5 hover:bg-muted"
                  >
                    <Checkbox
                      className="mt-1"
                      checked={isChecked}
                      onCheckedChange={(checked) => handleToggle(creative.id, checked)}
                    />
                    <div className="shrink-0 overflow-hidden rounded-sm border border-border">
                      <CreativeAiHtmlThumb
                        creative={creative}
                        displayWidth={48}
                        displayHeight={60}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium text-foreground">{title}</span>
                        <span className="text-xs text-muted-foreground">Post {idx + 1}</span>
                        {layoutLabel ? (
                          <span className="text-xs text-muted-foreground">· {layoutLabel}</span>
                        ) : null}
                      </div>
                      {subtitle ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {subtitle}
                        </p>
                      ) : null}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row sm:items-center">
          <button
            type="button"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <Button
            onClick={handleExport}
            disabled={selectedIds.size === 0 || exportInProgress}
            className="gap-2 sm:ml-auto"
          >
            <Download className="h-4 w-4" />
            {selectedIds.size > 1
              ? `Download ${selectedIds.size} posts as ZIP`
              : selectedIds.size === 1
                ? "Download 1 post"
                : "Download posts"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
