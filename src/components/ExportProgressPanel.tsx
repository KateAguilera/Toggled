import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExportJobPhase } from "@/lib/runCreativeExportJob";

export type ExportProgressStatus = "running" | "success" | "error";

type ExportProgressPanelProps = {
  visible: boolean;
  current: number;
  total: number;
  status: ExportProgressStatus;
  phase?: ExportJobPhase;
  message?: string;
  onDismiss: () => void;
};

export function ExportProgressPanel({
  visible,
  current,
  total,
  status,
  phase = "exporting",
  message,
  onDismiss,
}: ExportProgressPanelProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (status !== "success" || !visible) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [status, visible, onDismiss]);

  if (!mounted || !visible) return null;

  const progressPct =
    total > 0
      ? status === "success"
        ? 100
        : phase === "zipping"
          ? 100
          : Math.min(100, Math.round((current / total) * 100))
      : 0;

  const title =
    status === "success"
      ? "Export complete"
      : status === "error"
        ? "Export failed"
        : phase === "zipping"
          ? "Preparing download…"
          : "Exporting posts";

  const subtext =
    status === "running"
      ? phase === "zipping"
        ? "Packaging your files"
        : `${current} of ${total} post${total !== 1 ? "s" : ""}`
      : message;

  return createPortal(
    <div
      className={cn(
        "fixed bottom-4 right-4 z-[100] w-[min(calc(100vw-2rem),280px)] transition-all duration-300 ease-out",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
      )}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-md)]">
        <div className="flex items-start gap-3 p-4">
          <span className="mt-0.5 shrink-0">
            {status === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden />
            ) : status === "error" ? (
              <X className="h-5 w-5 text-destructive" aria-hidden />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">{title}</p>
            {subtext ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtext}</p>
            ) : null}
          </div>
          {(status === "error" || status === "success") && (
            <button
              type="button"
              onClick={onDismiss}
              className="shrink-0 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="h-1 w-full bg-muted">
          <div
            className={cn(
              "h-full transition-all duration-500 ease-out",
              status === "error" ? "bg-destructive" : "bg-accent",
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
