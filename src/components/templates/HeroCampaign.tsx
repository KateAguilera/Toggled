import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

/** Full-bleed hero. Optional eyebrow badge. No CTA. 
 * Canvas: 1080×1350
 * Title: 120-150px
 * Padding: 64px
 * Max-width: 72%
 */
export function HeroCampaign({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  return (
    <div className="relative h-full min-h-0 w-full flex-1">
      {image ? <img data-field="hero" src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
      <div className="pointer-events-none absolute inset-0" style={{ background: theme.heroOverlay }} />

      {/* Badge for Downtown Muse / Night Luxe */}
      {theme.heroBadge ? (
        <div
          data-field="badge"
          className={cn("absolute z-20 top-[64px] left-[64px]", theme.heroBadge.className)}
        >
          {eyebrow?.trim() || theme.heroBadge.label}
        </div>
      ) : null}

      <div className="relative z-10 flex h-full min-h-0 flex-col justify-end p-[64px]">
        <div className="max-w-[72%]">
          {title ? (
            <h1
              data-field="headline"
              className={cn(
                "text-white mb-6",
                theme.headingProps
                  ? cn("text-[120px]", theme.headingProps.leading, theme.headingProps.weight, theme.headingProps.tracking, theme.headingProps.transform)
                  : cn(
                      // Studio Minimal: soft luxury 120px
                      theme.id === "studio-minimal" && "text-[120px] font-light tracking-tight leading-[0.9]",
                      // Downtown Muse: bold caps 150px
                      theme.id === "downtown-muse" && "text-[150px] font-black leading-[0.82] tracking-[-0.08em] uppercase",
                      // Night Luxe: elegant 120px
                      theme.id === "night-luxe" && "text-[120px] font-light tracking-[-0.04em] leading-[0.9]",
                    ),
              )}
            >
              {title.split("\n").map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </h1>
          ) : null}
          
          {/* Subtitle only for Night Luxe */}
          {subtitle && theme.id === "night-luxe" ? (
            <p data-field="subheading" className="text-[26px] uppercase tracking-[0.22em] text-white/60">
              {subtitle}
            </p>
          ) : null}
          
          <span data-field="cta" style={{ display: "none" }} aria-hidden />
        </div>
      </div>
    </div>
  );
}
