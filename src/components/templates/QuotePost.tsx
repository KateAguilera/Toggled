import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

/** Image + quote overlay. No CTA.
 * Canvas: 1080×1350
 * Quote: 90-120px
 * Quote width: ~78%
 * Padding: 64px
 */
export function QuotePost({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  return (
    <div className="relative h-full min-h-0 w-full flex-1">
      {image ? <img data-field="hero" src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
      <div className="pointer-events-none absolute inset-0" style={{ background: theme.quoteOverlay }} />

      <div className="relative z-10 flex h-full min-h-0 flex-col justify-center items-center p-[64px]">
        <div className="flex flex-col items-center justify-center text-center max-w-[78%]">
          {title ? (
            <h2
              data-field="headline"
              className={cn(
                "text-white",
                theme.headingProps
                  ? cn("text-[110px] drop-shadow-md", theme.headingProps.leading, theme.headingProps.weight, theme.headingProps.tracking, theme.headingProps.transform)
                  : cn(
                      // Studio Minimal: soft, clean 110px
                      theme.id === "studio-minimal" && "text-[110px] font-light leading-[0.95] drop-shadow-sm",
                      // Downtown Muse: bold caps 120px
                      theme.id === "downtown-muse" && "text-[120px] font-black leading-[0.85] tracking-[-0.08em] uppercase drop-shadow-2xl",
                      // Night Luxe: elegant 110px
                      theme.id === "night-luxe" && "text-[110px] font-light leading-[0.92] tracking-[-0.04em] drop-shadow-lg",
                    ),
              )}
              style={{ color: theme.quoteForeground }}
            >
              {title.split("\n").map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h2>
          ) : null}
          
          {/* Only Night Luxe shows subtitle below quote */}
          {subtitle && theme.id === "night-luxe" ? (
            <div 
              data-field="subheading" 
              className="uppercase tracking-[0.24em] text-[26px] mt-6" 
              style={{ color: theme.quoteSubtitleForeground }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>

        <span data-field="cta" style={{ display: "none" }} aria-hidden />
      </div>
    </div>
  );
}
