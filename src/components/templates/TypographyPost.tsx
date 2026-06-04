import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

/** Large typography + corner image. No CTA.
 * Canvas: 1080×1350
 * Title: 110-140px
 * Accent stripe: 34% width
 * Corner image: 76% width × 38% height
 * Padding: 64px
 */
export function TypographyPost({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  const topLabel = eyebrow ?? subtitle;

  return (
    <div className="relative h-full min-h-0 w-full flex-1 overflow-hidden" style={{ background: theme.surface }}>
      {/* Vertical accent stripe (Downtown Muse only) */}
      {theme.id === "downtown-muse" ? (
        <div
          className="pointer-events-none absolute right-0 top-0 h-full w-[34%] opacity-[0.06]"
          style={{ background: theme.accent }}
        />
      ) : null}

      <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-[64px]">
        {topLabel ? (
          <div 
            data-field="eyebrow" 
            className="uppercase tracking-[0.18em] text-[26px]"
            style={{ color: theme.mutedText }}
          >
            {topLabel}
          </div>
        ) : (
          <div />
        )}

        <div className="flex min-h-0 flex-1 flex-col justify-center pb-[380px]">
          <div className="max-w-[500px]">
            {title ? (
              <h2
                data-field="headline"
                className={cn(
                  "mb-8",
                  theme.headingProps
                    ? cn("text-[130px]", theme.headingProps.leading, theme.headingProps.weight, theme.headingProps.tracking, theme.headingProps.transform)
                    : cn(
                        // Studio Minimal: clean, soft 130px
                        theme.id === "studio-minimal" && "text-[130px] font-light tracking-[-0.04em] leading-[0.9]",
                        // Downtown Muse: bold caps 140px
                        theme.id === "downtown-muse" && "text-[140px] font-black tracking-[-0.08em] leading-[0.8] uppercase",
                        // Night Luxe: elegant caps 140px
                        theme.id === "night-luxe" && "text-[140px] font-light tracking-[-0.06em] leading-[0.84]",
                      ),
                )}
                style={{ color: theme.text }}
              >
                {title.split("\n").map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </h2>
            ) : null}
          </div>
        </div>

        <span data-field="cta" style={{ display: "none" }} aria-hidden />

        {image ? (
          <div
            className="pointer-events-none absolute bottom-0 right-0 z-[1] overflow-hidden shadow-2xl"
            style={{
              width: "76%",
              height: "38%",
              borderTopLeftRadius: "32px",
              borderLeft: theme.cornerImageBorder,
              borderTop: theme.cornerImageBorder,
            }}
          >
            <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
