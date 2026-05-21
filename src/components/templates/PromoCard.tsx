import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

/** Only template with CTA. Two variants: stacked (Studio Minimal) or fullbleed overlay (Downtown Muse, Night Luxe).
 * Canvas: 1080×1350
 * Image: 58% / Content: 42%
 * Title: 120-150px
 * CTA: 18-24px
 * Padding: 64px
 */
export function PromoCard({ theme, image, title, subtitle, eyebrow, cta, meta }: TemplateContentProps) {
  const showCta = Boolean(cta && theme.cta?.enabled !== false);

  // Studio Minimal: stacked layout
  if (theme.promoVariant === "stacked") {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col p-[64px]" style={{ background: theme.promoCardBackground }}>
        <div className="relative mb-6 h-[58%] min-h-0 shrink-0 overflow-hidden rounded-[32px]">
          {image ? <img data-field="hero" src={image} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-between px-3 pb-3">
          <div>
            {title ? (
              <div
                data-field="headline"
                className="text-[120px] font-light leading-none mb-6"
                style={{ color: theme.promoTitleColor }}
              >
                {title.split("\n").map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          {showCta ? (
            <button
              data-field="cta"
              type="button"
              className="inline-flex w-fit items-center rounded-full px-[40px] py-[24px] text-[18px] uppercase tracking-[0.18em]"
              style={{
                background: theme.ctaBackground,
                color: theme.ctaText,
              }}
            >
              {cta}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  // Downtown Muse & Night Luxe: fullbleed overlay
  return (
    <div
      className="relative flex h-full min-h-0 w-full flex-1 flex-col justify-between overflow-hidden p-[64px]"
      style={{ background: theme.promoCardBackground }}
    >
      {image ? (
        <img
          data-field="hero"
          src={image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: theme.promoImageOpacity }}
        />
      ) : null}

      <div className="relative z-10 flex items-center justify-between gap-2">
        {eyebrow ? (
          <div 
            data-field="eyebrow" 
            className="uppercase tracking-[0.18em] text-[14px]" 
            style={{ color: theme.promoHeaderForeground }}
          >
            {eyebrow}
          </div>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          {/* Night Luxe meta chip */}
          {theme.promoMetaChip && meta ? (
            <div
              className="rounded-full px-[24px] py-[12px] text-[14px] uppercase tracking-[0.18em]"
              style={{
                border: theme.promoMetaChip.border,
                background: theme.promoMetaChip.background,
                color: theme.promoMetaChip.text,
              }}
            >
              {meta}
            </div>
          ) : null}
          {/* Downtown Muse accent dot */}
          {theme.promoHeaderAccentDot ? <div className="h-[24px] w-[24px] shrink-0 rounded-full" style={{ background: theme.accent }} /> : null}
        </div>
      </div>

      <div className="relative z-10 min-h-0">
        {title ? (
          <div 
            data-field="headline" 
            className={cn(
              "mb-6",
              theme.id === "downtown-muse" && "text-[150px] font-black leading-[0.82] tracking-[-0.08em] uppercase",
              theme.id === "night-luxe" && "text-[140px] font-light leading-[0.84] tracking-[-0.06em]"
            )} 
            style={{ color: theme.promoTitleColor }}
          >
            {title.split("\n").map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        ) : null}
        {subtitle ? (
          <div 
            data-field="subheading" 
            className="text-[24px] leading-relaxed max-w-[400px] mb-8" 
            style={{ color: theme.promoSubtitleForeground }}
          >
            {subtitle}
          </div>
        ) : null}
        {showCta ? (
          <button
            data-field="cta"
            type="button"
            className={cn(
              "inline-flex items-center rounded-full px-[40px] py-[24px] text-[18px] uppercase tracking-[0.18em]",
              theme.id === "downtown-muse" && "font-bold",
              theme.id === "night-luxe" && "font-normal"
            )}
            style={{
              background: theme.ctaBackground,
              color: theme.ctaText,
            }}
          >
            {cta}
          </button>
        ) : null}
      </div>
    </div>
  );
}
