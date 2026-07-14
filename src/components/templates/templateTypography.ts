import { cn } from "@/lib/utils";
import type { BrandHeadingScale, Theme } from "@/types/theme";

export function labelClass(theme: Theme, className?: string): string {
  const treatment = {
    "tracked-caps": "uppercase tracking-[0.2em]",
    "small-caps": "normal-case tracking-[0.08em] [font-variant-caps:small-caps]",
    "sentence-sans": "normal-case tracking-normal",
  }[theme.labelCategory ?? "tracked-caps"];

  return cn(treatment, className);
}

export function headlineLeadingClass(scale: BrandHeadingScale | undefined, fallback: BrandHeadingScale = "large"): string {
  const resolved = scale ?? fallback;
  return resolved === "small" || resolved === "medium" ? "leading-[0.9]" : "leading-[0.86]";
}
