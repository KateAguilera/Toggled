import { TOGGLED_DEMO_LAYOUTS } from "@/lib/toggledTemplateDemoContent";
import { downtownMuse, nightLuxe, studioMinimal } from "@/themes";
import type { Theme } from "@/types/theme";
import { ScaledToggledTemplateCell } from "./ToggledTemplateCells";

function ThemeSection({ theme, blurb }: { theme: Theme; blurb: string }) {
  return (
    <section
      className="space-y-8 rounded-2xl border px-4 py-10 md:px-8 md:py-12"
      style={{ background: theme.background, borderColor: theme.border }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <div
            className="inline-flex items-center rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.3em]"
            style={{ background: theme.accent, color: theme.background }}
          >
            {theme.name}
          </div>
          <h2 className="max-w-3xl text-3xl font-light leading-tight tracking-tight md:text-4xl" style={{ color: theme.text }}>
            Feed preview — six layouts
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed md:text-base" style={{ color: theme.mutedText }}>
            {blurb}
          </p>
        </div>
        <div
          className="rounded-full border px-4 py-2 text-sm shadow-sm"
          style={{ background: theme.surface, borderColor: theme.border, color: theme.mutedText }}
        >
          6 reusable layouts
        </div>
      </div>
      <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {TOGGLED_DEMO_LAYOUTS.map((layout) => (
          <div key={`${theme.id}-${layout.type}`} className="flex flex-col gap-3 min-w-0">
            <ScaledToggledTemplateCell layout={layout} theme={theme} />
            <div className="px-1">
              <div className="text-xs font-medium uppercase tracking-[0.2em]" style={{ color: theme.text }}>
                {layout.title}
              </div>
              <div className="mt-0.5 text-xs" style={{ color: theme.mutedText }}>
                {layout.subtitle}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const BLURBS: Record<Theme["id"], string> = {
  "studio-minimal": "Quiet luxury, soft editorial type, and subtle overlays — rhode-style beauty energy.",
  "downtown-muse": "Indie magazine contrast, flash-ready heroes, and pink accent moments.",
  "night-luxe": "Espresso and candlelight — cinematic type and deep overlays for evening campaigns.",
};

export function FeedPreview() {
  return (
    <div className="space-y-20 px-4 py-10 md:px-10">
      <ThemeSection theme={studioMinimal} blurb={BLURBS["studio-minimal"]} />
      <ThemeSection theme={downtownMuse} blurb={BLURBS["downtown-muse"]} />
      <ThemeSection theme={nightLuxe} blurb={BLURBS["night-luxe"]} />
    </div>
  );
}
