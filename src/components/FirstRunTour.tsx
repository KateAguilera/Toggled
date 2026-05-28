import { useCallback, useEffect, useLayoutEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  FIRST_RUN_TOUR_STEP_COUNT,
  FIRST_RUN_TOUR_STEPS,
  type FirstRunTourStep,
} from "@/lib/firstRunTourSteps";

const SPOTLIGHT_PADDING = 8;

type Rect = { top: number; left: number; width: number; height: number };

function resolveTargetElement(step: FirstRunTourStep): HTMLElement | null {
  if (step.resolveTarget) {
    return step.resolveTarget();
  }
  return document.querySelector<HTMLElement>(step.target);
}

function unionRects(a: Rect, b: Rect): Rect {
  const top = Math.min(a.top, b.top);
  const left = Math.min(a.left, b.left);
  const right = Math.max(a.left + a.width, b.left + b.width);
  const bottom = Math.max(a.top + a.height, b.top + b.height);
  return { top, left, width: right - left, height: bottom - top };
}

function measureTarget(step: FirstRunTourStep): Rect | null {
  if (step.id === "home-recipe-cta") {
    const hero = document.querySelector<HTMLElement>('[data-tour="home-hero-cta"]');
    const card = document.querySelector<HTMLElement>('[data-tour="home-first-card"]');
    const heroRect = hero?.getBoundingClientRect();
    const cardRect = card?.getBoundingClientRect();
    if (heroRect && heroRect.width > 0) {
      const r = {
        top: heroRect.top,
        left: heroRect.left,
        width: heroRect.width,
        height: heroRect.height,
      };
      if (cardRect && cardRect.width > 0) {
        return unionRects(r, {
          top: cardRect.top,
          left: cardRect.left,
          width: cardRect.width,
          height: cardRect.height,
        });
      }
      return r;
    }
    if (cardRect && cardRect.width > 0) {
      return {
        top: cardRect.top,
        left: cardRect.left,
        width: cardRect.width,
        height: cardRect.height,
      };
    }
    return null;
  }

  const el = resolveTargetElement(step);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

function stepPage(stepIndex: number): "home" | "brand" {
  if (stepIndex <= 3) return "home";
  if (stepIndex <= 7) return "brand";
  return "home";
}

function isOnPageForStep(stepIndex: number, pathname: string): boolean {
  const page = stepPage(stepIndex);
  if (page === "home") return pathname.includes("/home");
  return pathname.includes("/brand-dna");
}

function TourScrim({
  padded,
  allowPointerThroughHole,
  maskId,
}: {
  padded: Rect | null;
  allowPointerThroughHole: boolean;
  maskId: string;
}) {
  if (!padded) {
    return <div className="fixed inset-0 z-[60] bg-black/55 pointer-events-auto" aria-hidden />;
  }

  return (
    <>
      <svg className="fixed inset-0 z-[60] h-full w-full pointer-events-none" aria-hidden>
        <defs>
          <mask id={`${maskId}-visual`}>
            <rect width="100%" height="100%" fill="white" />
            <rect
              x={padded.left}
              y={padded.top}
              width={padded.width}
              height={padded.height}
              rx="12"
              fill="black"
            />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0, 0, 0, 0.55)" mask={`url(#${maskId}-visual)`} />
        <rect
          x={padded.left}
          y={padded.top}
          width={padded.width}
          height={padded.height}
          rx="12"
          fill="none"
          stroke="hsl(var(--accent))"
          strokeWidth="2"
          style={{ filter: "drop-shadow(0 0 12px rgba(200, 245, 60, 0.5))" }}
        />
      </svg>
      <svg className="fixed inset-0 z-[60] h-full w-full pointer-events-auto" aria-hidden>
        <defs>
          <mask id={`${maskId}-hit`}>
            <rect width="100%" height="100%" fill="white" />
            {allowPointerThroughHole ? (
              <rect
                x={padded.left}
                y={padded.top}
                width={padded.width}
                height={padded.height}
                rx="12"
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.01)" mask={`url(#${maskId}-hit)`} />
      </svg>
    </>
  );
}

type FirstRunTourOverlayProps = {
  activeStep: number;
  pathname: string;
  onNext: () => void;
  onSkip: () => void;
  onCompleteFromClick: () => void;
  onAdvanceToStep: (step: number) => void;
};

export function FirstRunTourOverlay({
  activeStep,
  pathname,
  onNext,
  onSkip,
  onCompleteFromClick,
  onAdvanceToStep,
}: FirstRunTourOverlayProps) {
  const step = FIRST_RUN_TOUR_STEPS[activeStep];
  const maskId = useId().replace(/:/g, "");
  const [rect, setRect] = useState<Rect | null>(null);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const updateGeometry = useCallback(() => {
    if (!step) return;

    const interactive = step.interaction === "click";
    const el = step.id === "home-recipe-cta" ? null : resolveTargetElement(step);

    document.querySelectorAll<HTMLElement>(".first-run-tour-target").forEach((node) => {
      node.classList.remove("first-run-tour-target");
    });

    if (interactive) {
      if (step.id === "home-recipe-cta") {
        document.querySelectorAll<HTMLElement>('[data-tour="home-hero-cta"], [data-tour="home-first-card"]').forEach((node) => {
          node.classList.add("first-run-tour-target");
        });
      } else if (el) {
        el.classList.add("first-run-tour-target");
      }
    }

    if (el && !interactive) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }

    window.setTimeout(() => {
      const measured = measureTarget(step);
      setRect(measured);
      if (!measured) return;

      const popoverWidth = Math.min(320, window.innerWidth - 32);
      const gap = 12;
      const pad = SPOTLIGHT_PADDING;
      let top = measured.top + measured.height + gap + pad;
      let left = measured.left;

      if (step.id === "nav-brand" || step.id === "nav-recipes") {
        top = measured.top + measured.height + gap;
        left = Math.min(measured.left, window.innerWidth - popoverWidth - 16);
      } else if (step.id === "home-generate-bar") {
        top = measured.top - 240 - gap;
        left = Math.max(16, measured.left + measured.width / 2 - popoverWidth / 2);
      } else {
        left = Math.max(16, Math.min(left, window.innerWidth - popoverWidth - 16));
        if (top + 240 > window.innerHeight) {
          top = measured.top - 240 - gap;
        }
      }

      setPopoverStyle({
        top: Math.max(16, top),
        left: Math.max(16, left),
        width: popoverWidth,
      });
    }, interactive ? 0 : 280);
  }, [step]);

  useLayoutEffect(() => {
    updateGeometry();
    window.addEventListener("resize", updateGeometry);
    window.addEventListener("scroll", updateGeometry, true);
    return () => {
      window.removeEventListener("resize", updateGeometry);
      window.removeEventListener("scroll", updateGeometry, true);
      document.querySelectorAll(".first-run-tour-target").forEach((node) => {
        node.classList.remove("first-run-tour-target");
      });
    };
  }, [updateGeometry, activeStep, pathname]);

  useEffect(() => {
    if (!step || step.interaction !== "click") return;

    const selectors =
      step.id === "home-recipe-cta"
        ? ['[data-tour="home-hero-cta"]', '[data-tour="home-first-card"]']
        : [step.target];

    const elements = selectors
      .map((sel) => document.querySelector<HTMLElement>(sel))
      .filter((el): el is HTMLElement => el != null);

    const handleClick = () => {
      if (step.id === "nav-brand") {
        onAdvanceToStep(4);
        return;
      }
      if (step.id === "nav-recipes") {
        onAdvanceToStep(8);
        return;
      }
      onCompleteFromClick();
    };

    elements.forEach((el) => {
      el.addEventListener("click", handleClick, { capture: true, once: true });
    });

    return () => {
      elements.forEach((el) => {
        el.removeEventListener("click", handleClick, { capture: true });
      });
    };
  }, [step, activeStep, onCompleteFromClick, onAdvanceToStep]);

  if (!step || !isOnPageForStep(activeStep, pathname)) {
    return null;
  }

  const padded = rect
    ? {
        top: rect.top - SPOTLIGHT_PADDING,
        left: rect.left - SPOTLIGHT_PADDING,
        width: rect.width + SPOTLIGHT_PADDING * 2,
        height: rect.height + SPOTLIGHT_PADDING * 2,
      }
    : null;

  return createPortal(
    <>
      <TourScrim
        padded={padded}
        allowPointerThroughHole={step.interaction === "click"}
        maskId={maskId}
      />

      <div
        className="fixed z-[70] pointer-events-none"
        style={popoverStyle}
        role="dialog"
        aria-labelledby="first-run-tour-title"
        aria-describedby="first-run-tour-body"
      >
        <div className="pointer-events-auto rounded-[var(--radius)] border border-border bg-card p-5 shadow-[var(--shadow-md)]">
          {step.eyebrow ? (
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{step.eyebrow}</p>
          ) : null}
          <h2 id="first-run-tour-title" className="text-base font-semibold text-foreground">
            {step.title}
          </h2>
          <p id="first-run-tour-body" className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {step.body}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Step {activeStep + 1} of {FIRST_RUN_TOUR_STEP_COUNT}
          </p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="text-xs text-muted-foreground underline-offset-2 hover:underline"
            >
              Skip tour
            </button>
            {step.interaction === "next" ? (
              <Button type="button" size="sm" onClick={onNext}>
                Next
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => resolveTargetElement(step)?.click()}
              >
                Continue
              </Button>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
