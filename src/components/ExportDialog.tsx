import { useState, useCallback, useEffect } from "react";
import { Loader2, Download, ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Database } from "@/integrations/supabase/types";

type Creative = Database["public"]["Tables"]["creatives"]["Row"];

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatives: Creative[];
  onExport: (ids: string[], onProgress: (current: number) => void) => Promise<void>;
}

export function ExportDialog({
  open,
  onOpenChange,
  creatives,
  onExport,
}: ExportDialogProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(creatives.map((c) => c.id))
  );
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  // Reset selection to all-selected whenever the dialog opens
  useEffect(() => {
    if (open) {
      setSelectedIds(new Set(creatives.map((c) => c.id)));
      setExporting(false);
      setProgress(null);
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
    [creatives]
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

  const handleExport = async () => {
    if (selectedIds.size === 0 || exporting) return;
    const ids = creatives.filter((c) => selectedIds.has(c.id)).map((c) => c.id);
    setExporting(true);
    setProgress({ current: 0, total: ids.length });
    try {
      await onExport(ids, (current) => setProgress({ current, total: ids.length }));
    } finally {
      setExporting(false);
      setProgress(null);
      onOpenChange(false);
    }
  };

  const getLabel = (creative: Creative, idx: number): string => {
    return (
      creative.caption_text?.trim() ||
      creative.header_text?.trim() ||
      `Post ${idx + 1}`
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!exporting) onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export posts</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {/* Select all row */}
          <label className="flex items-center gap-3 px-1 py-2 rounded-[var(--radius)] hover:bg-muted cursor-pointer border-b border-border pb-3">
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={handleSelectAll}
              disabled={exporting}
            />
            <span className="text-sm font-medium text-foreground">Select all</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {selectedIds.size} / {creatives.length} selected
            </span>
          </label>

          {/* Post list */}
          <ScrollArea className="max-h-80 pr-1">
            <div className="flex flex-col gap-1">
              {creatives.map((creative, idx) => {
                const isChecked = selectedIds.has(creative.id);
                return (
                  <label
                    key={creative.id}
                    className="flex items-center gap-3 px-1 py-2 rounded-[var(--radius)] hover:bg-muted cursor-pointer"
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={(checked) => handleToggle(creative.id, checked)}
                      disabled={exporting}
                    />
                    {/* Thumbnail */}
                    <div className="h-10 w-10 shrink-0 rounded-sm overflow-hidden bg-muted flex items-center justify-center border border-border">
                      {creative.ai_image_url ? (
                        <img
                          src={creative.ai_image_url}
                          alt={getLabel(creative, idx)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    {/* Label */}
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {getLabel(creative, idx)}
                      </span>
                      <span className="text-xs text-muted-foreground">Post {idx + 1}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center">
          {!exporting && (
            <button
              type="button"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
          )}
          <Button
            onClick={() => void handleExport()}
            disabled={selectedIds.size === 0 || exporting}
            className="gap-2 sm:ml-auto"
          >
            {exporting && progress ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Exporting {progress.current} of {progress.total}…
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Export {selectedIds.size > 0 ? `${selectedIds.size} post${selectedIds.size !== 1 ? "s" : ""}` : "posts"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
