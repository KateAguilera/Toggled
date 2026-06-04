import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

/** Image + text split. No CTA.
 * Canvas: 1080×1350
 * Image: 55% / Text: 45%
 * Title: 80-110px
 * Padding: 64px
 */
export function EditorialSplit({ theme, image, title, subtitle, eyebrow }: TemplateContentProps) {
  const topLabel = eyebrow ?? subtitle;

  return (
    <div className="grid h-full min-h-0 w-full flex-1 grid-cols-[55fr_45fr] overflow-hidden">
      <div className="relative h-full overflow-hidden">
        {image ? (
          <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full bg-neutral-200" />
        )}
      </div>
      <div
        className="flex h-full min-h-0 flex-col justify-end p-[64px]"
        style={{ background: theme.splitTextPanelBg }}
      >
        {topLabel ? (
          <div 
            data-field="eyebrow" 
            className={cn(
              "uppercase mb-4",
              theme.id === "downtown-muse" 
                ? "tracking-[0.22em] text-[26px] font-normal"
                : "tracking-[0.2em] text-[26px] font-normal"
            )} 
            style={{ color: theme.mutedText }}
          >
            {topLabel}
          </div>
        ) : null}
        
        {title ? (
          <h2 
            data-field="headline" 
            className={cn(
              theme.headingProps
                ? cn("text-[90px]", theme.headingProps.leading, theme.headingProps.weight, theme.headingProps.tracking, theme.headingProps.transform)
                : cn(
                    // Studio Minimal: soft luxury 80px
                    theme.id === "studio-minimal" && "text-[80px] font-light leading-tight",
                    // Downtown Muse: bold uppercase 110px
                    theme.id === "downtown-muse" && "text-[110px] font-black leading-[0.82] tracking-[-0.06em] uppercase",
                    // Night Luxe: elegant light 100px
                    theme.id === "night-luxe" && "text-[100px] font-light leading-[0.9] tracking-[-0.04em]",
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
        
        <span data-field="cta" style={{ display: "none" }} aria-hidden />
        <span data-field="subheading" style={{ display: "none" }} aria-hidden />
      </div>
    </div>
  );
}
