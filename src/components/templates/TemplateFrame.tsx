import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Theme } from "@/types/theme";
import { themeImageFilter } from "@/types/theme";

export type TemplateFrameProps = {
  theme: Theme;
  children: ReactNode;
  className?: string;
  /** preview = responsive max width; export = fixed artboard pixels */
  variant?: "preview" | "export";
  /** Absolute-positioned chrome (e.g. logo + @handle) for SSR export parity with legacy HTML shells */
  exportOverlay?: ReactNode;
  /** Export artboard size (defaults 1080×1350 portrait feed) */
  exportSize?: { width: number; height: number };
};

/**
 * Shared 4:5 shell for IG-style templates. Inner templates fill this frame (h-full).
 * Applies `theme.spacing.outer`, global image filter for descendants, and `--toggled-img-filter`.
 */
export function TemplateFrame({ theme, children, className, variant = "preview", exportOverlay, exportSize }: TemplateFrameProps) {
  const isExport = variant === "export";
  const size = exportSize ?? { width: 1080, height: 1350 };

  return (
    <div
      data-export-root={isExport ? "" : undefined}
      className={cn(
        "relative overflow-hidden",
        theme.borderWidthClass,
        theme.tailwindOverrides?.containerClass,
        isExport ? "shrink-0" : "aspect-[4/5] w-full max-w-[420px] sm:max-w-[480px]",
        className,
      )}
      style={{
        background: theme.background,
        borderColor: theme.border,
        borderRadius: theme.radiusCard,
        boxShadow: theme.cardShadow,
        fontFamily: theme.fontFamily ? `"${theme.fontFamily}", "Inter", system-ui, -apple-system, sans-serif` : undefined,
        ...(isExport ? { width: size.width, height: size.height } : {}),
      }}
    >
      <div
        className="absolute inset-0 flex min-h-0 w-full flex-col"
        style={{ padding: theme.spacing.outer }}
      >
        <div
          className="toggled-template-canvas flex min-h-0 w-full flex-1 flex-col"
          data-text-case={theme.textCase ?? undefined}
          data-density={theme.density ?? undefined}
          data-photo-dominance={theme.photoDominance ?? undefined}
          data-layout-mood={theme.layoutMood ?? undefined}
          data-text-placement={theme.textPlacement ?? undefined}
          data-image-frame-style={theme.imageFrameStyle ?? undefined}
          data-image-crop-style={theme.imageCropStyle ?? undefined}
          data-overlay-strength={theme.overlayStrength ?? undefined}
          data-cta-style={theme.ctaStyle ?? undefined}
          data-visual-world={theme.visualWorldId ?? undefined}
          style={
            {
              ["--toggled-img-filter" as string]: themeImageFilter(theme),
            } as CSSProperties
          }
        >
          {children}
        </div>
      </div>
      {exportOverlay}
    </div>
  );
}
