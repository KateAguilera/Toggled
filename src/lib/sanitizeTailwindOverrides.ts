import type { BrandTailwindOverrides } from "@/types/brandTheme";

const EXACT_ALLOWED = new Set([
  "italic",
  "not-italic",
  "uppercase",
  "lowercase",
  "normal-case",
  "underline",
  "no-underline",
  "line-through",
  "border-dashed",
  "border-double",
]);

const PREFIX_ALLOWED = [
  "shadow-",
  "rotate-",
  "-rotate-",
  "skew-x-",
  "-skew-x-",
  "skew-y-",
  "-skew-y-",
  "font-",
  "tracking-",
  "ring-",
];

const BLOCKED_PREFIXES = [
  "absolute",
  "relative",
  "fixed",
  "sticky",
  "inset-",
  "top-",
  "right-",
  "bottom-",
  "left-",
  "z-",
  "w-",
  "h-",
  "min-w-",
  "min-h-",
  "max-w-",
  "max-h-",
  "flex",
  "grid",
  "block",
  "inline",
  "hidden",
  "overflow-",
  "object-",
  "aspect-",
  "p-",
  "m-",
  "gap-",
  "translate-",
  "scale-",
  "-translate-",
  "-scale-",
  "opacity-",
  "pointer-events-",
];

const DANGEROUS_CHARACTERS = /[;{}<>"'\\`@]|url\(|var\(|calc\(|expression/i;

export function sanitizeTailwindClassList(raw: unknown): string {
  if (typeof raw !== "string") return "";

  const validatedClasses: string[] = [];
  for (const rawClass of raw.trim().split(/\s+/)) {
    const className = rawClass.trim();
    if (!className || className.length > 80) continue;
    if (className.includes("[") || className.includes("]")) continue;
    if (DANGEROUS_CHARACTERS.test(className)) continue;
    if (BLOCKED_PREFIXES.some((prefix) => className.startsWith(prefix))) continue;

    if (EXACT_ALLOWED.has(className) || PREFIX_ALLOWED.some((prefix) => className.startsWith(prefix))) {
      validatedClasses.push(className);
    }
  }

  return validatedClasses.slice(0, 12).join(" ");
}

export function sanitizeTailwindOverrides(raw: unknown): BrandTailwindOverrides | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;

  const overrides = raw as Record<string, unknown>;
  const containerClass = sanitizeTailwindClassList(overrides.containerClass);
  const headingClass = sanitizeTailwindClassList(overrides.headingClass);
  const cardClass = sanitizeTailwindClassList(overrides.cardClass);

  if (!containerClass && !headingClass && !cardClass) return undefined;

  return {
    ...(containerClass ? { containerClass } : {}),
    ...(headingClass ? { headingClass } : {}),
    ...(cardClass ? { cardClass } : {}),
  };
}
