import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  sm: "text-base",
  md: "text-xl",
  lg: "text-3xl",
} as const;

export type ToggledWordmarkSize = keyof typeof SIZE_CLASSES;

interface ToggledWordmarkProps {
  size?: ToggledWordmarkSize;
  className?: string;
}

/**
 * Canonical toggled. wordmark — lowercase with muted period, Britanica font.
 */
export function ToggledWordmark({ size = "md", className }: ToggledWordmarkProps) {
  return (
    <span
      className={cn(
        "font-['Britanica',sans-serif] font-bold tracking-[-0.02em] leading-none text-foreground",
        SIZE_CLASSES[size],
        className,
      )}
      aria-label="toggled."
    >
      toggled<span className="text-muted-foreground">.</span>
    </span>
  );
}
