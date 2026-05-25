import { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ToggledWordmark } from "@/components/ToggledWordmark";

type BrandedLoadingVariant = "fullPage" | "embedded" | "overlay";

interface BrandedLoadingScreenProps {
  variant?: BrandedLoadingVariant;
  message?: string;
  /** Optional content below the spinner (e.g. GenerationProgress step list) */
  children?: ReactNode;
  className?: string;
  /** For overlay: controls visibility */
  visible?: boolean;
}

function LoadingContent({
  message,
  showWordmark,
  children,
}: {
  message?: string;
  showWordmark: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-center animate-in fade-in duration-300">
      {showWordmark && <ToggledWordmark size="lg" />}
      <Loader2 className="h-8 w-8 animate-spin text-accent" aria-hidden />
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      {children}
    </div>
  );
}

/**
 * Branded loading UI — purple-grey chrome, lime accent spinner, toggled. wordmark.
 */
export function BrandedLoadingScreen({
  variant = "embedded",
  message,
  children,
  className,
  visible = true,
}: BrandedLoadingScreenProps) {
  if (variant === "fullPage") {
    return (
      <div
        className={cn(
          "flex min-h-screen items-center justify-center bg-background px-4",
          className,
        )}
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <LoadingContent message={message} showWordmark={true}>
          {children}
        </LoadingContent>
      </div>
    );
  }

  if (variant === "overlay") {
    return (
      <div
        className={cn(
          "fixed inset-0 z-[110] flex items-center justify-center p-6 transition-opacity duration-300",
          visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
          className,
        )}
        role="status"
        aria-live="polite"
        aria-busy={visible}
        aria-hidden={!visible}
      >
        <div className="absolute inset-0 bg-background/75 backdrop-blur-sm" />
        <div className="relative w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-md)]">
          <LoadingContent message={message} showWordmark={true}>
            {children}
          </LoadingContent>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("flex items-center justify-center py-20 min-h-[40vh]", className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoadingContent message={message} showWordmark={false}>
        {children}
      </LoadingContent>
    </div>
  );
}
