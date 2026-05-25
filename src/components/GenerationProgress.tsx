import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ToggledWordmark } from "@/components/ToggledWordmark";

export interface GenerationStep {
  label: string;
  /** Optional sub-label shown under the main label while this step is active */
  sublabel?: string;
}

interface GenerationProgressProps {
  steps: GenerationStep[];
  /** Index of the currently-running step (0-based). All steps before this are "done". */
  currentStep: number;
  /** When false the component fades out and takes no space */
  isVisible: boolean;
  /** When true, renders as a fixed viewport overlay instead of inline */
  overlay?: boolean;
  className?: string;
}

/**
 * Animated step-by-step progress indicator shown while AI is generating.
 * Steps appear one by one: completed steps show a green tick, the active
 * step pulses, and upcoming steps are faded until their turn.
 */
export function GenerationProgress({
  steps,
  currentStep,
  isVisible,
  overlay = false,
  className,
}: GenerationProgressProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reveal steps one at a time as currentStep advances
  useEffect(() => {
    if (!isVisible) {
      setVisibleCount(0);
      return;
    }
    setVisibleCount((prev) => Math.max(prev, currentStep + 1));
  }, [currentStep, isVisible]);

  // When first shown, stagger in the first step immediately
  useEffect(() => {
    if (isVisible && visibleCount === 0) {
      setVisibleCount(1);
    }
  }, [isVisible, visibleCount]);

  const progress = steps.length > 0 ? ((currentStep + 0.5) / steps.length) * 100 : 0;

  const stepList = (
    <ol className="space-y-3">
      {steps.map((step, i) => {
        const isCompleted = i < currentStep;
        const isActive = i === currentStep;
        const stepVisible = i < visibleCount;

        return (
          <li
            key={i}
            className={cn(
              "flex items-start gap-3 transition-all duration-500 ease-out",
              stepVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
            )}
            style={{
              transitionDelay: stepVisible ? `${i * 80}ms` : "0ms",
            }}
          >
            <span className="mt-0.5 shrink-0">
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-accent" />
              ) : isActive ? (
                <Loader2 className="h-5 w-5 text-accent animate-spin" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/40" />
              )}
            </span>

            <span className="flex flex-col min-w-0">
              <span
                className={cn(
                  "text-sm font-medium leading-snug transition-colors duration-300",
                  isCompleted && "text-muted-foreground line-through decoration-muted-foreground/40",
                  isActive && "text-foreground",
                  !isCompleted && !isActive && "text-muted-foreground/50",
                )}
              >
                {step.label}
              </span>
              {isActive && step.sublabel && (
                <span className="text-xs text-muted-foreground mt-0.5 animate-fade-in">
                  {step.sublabel}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );

  const progressPanel = (
    <div className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-md)]">
      <div className="flex flex-col items-center gap-4 p-5 pt-6">
        <ToggledWordmark size="sm" />
        {stepList}
      </div>
      <div className="h-1 w-full bg-muted">
        <div
          className="h-full bg-accent transition-all duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );

  if (overlay) {
    if (!mounted) return null;

    return createPortal(
      <div
        className={cn(
          "fixed inset-0 z-[110] flex items-center justify-center p-6 transition-opacity duration-300 ease-in-out",
          isVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
          className,
        )}
        aria-live="polite"
        aria-label="Generation progress"
        aria-hidden={!isVisible}
      >
        <div className="absolute inset-0 bg-background/75 backdrop-blur-sm" />
        <div className="relative w-full max-w-sm">{progressPanel}</div>
      </div>,
      document.body,
    );
  }

  return (
    <div
      className={cn(
        "transition-all duration-500 ease-in-out overflow-hidden",
        isVisible ? "opacity-100 max-h-[400px]" : "opacity-0 max-h-0",
        className,
      )}
      aria-live="polite"
      aria-label="Generation progress"
    >
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-5 space-y-4">
        <ToggledWordmark size="sm" className="mx-auto" />
        <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        {stepList}
      </div>
    </div>
  );
}
