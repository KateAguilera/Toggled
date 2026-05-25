import { cn } from "@/lib/utils";
import type { TemplateContentProps } from "@/types/theme";

function fourImages(images: string[] | undefined, fallback: string): string[] {
  const src = images?.filter(Boolean) ?? [];
  const out: string[] = [];
  for (let i = 0; i < 4; i++) {
    out.push(src[i] ?? src[src.length - 1] ?? fallback);
  }
  return out;
}

/** 2×2 collage. No CTA. Fourth cell: title on accent.
 * Canvas: 1080×1350
 * Grid: 2×2
 * Gap: 24px
 * Outer padding: 24px
 * Image radius: 32px
 */
export function MoodboardGrid({ theme, images, title, image, eyebrow }: TemplateContentProps) {
  const fallback = image ?? "";
  const cells = fourImages(images, fallback);

  return (
    <div
      className="grid h-full min-h-0 w-full flex-1 grid-cols-2 grid-rows-2 gap-[24px] p-[24px]"
      style={{ background: theme.surface }}
    >
      {cells.slice(0, 3).map((src, i) => (
        <img
          key={`${src}-${i}`}
          data-field={i === 0 ? "hero" : undefined}
          src={src}
          alt=""
          className="h-full w-full object-cover rounded-[32px]"
        />
      ))}
      <div
        className="flex flex-col items-start justify-end p-[32px] rounded-[32px]"
        style={{
          background: theme.id === "studio-minimal" ? theme.accent : theme.moodboardLabelBg,
        }}
      >
        <div
          data-field="moodboardTitle"
            className={cn(
            "uppercase tracking-[0.18em] text-[26px]",
            theme.id === "downtown-muse" && "font-bold"
          )}
          style={{ 
            color: theme.id === "studio-minimal" ? theme.text : theme.moodboardLabelText 
          }}
        >
          {title ?? "Moodboard Grid"}
        </div>
        <span data-field="cta" style={{ display: "none" }} aria-hidden />
      </div>
    </div>
  );
}
