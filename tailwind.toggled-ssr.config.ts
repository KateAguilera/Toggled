import type { Config } from "tailwindcss";
import base from "./tailwind.config";

/** Narrow content scan for Toggled SSR export CSS (keeps edge bundle CSS small). */
export default {
  ...base,
  content: [
    "./src/components/templates/**/*.{ts,tsx}",
    "!./src/components/templates/LayoutSpecPreviewFrame.tsx",
    "./src/server/**/*.{ts,tsx}",
    "./src/lib/utils.ts",
    "./src/lib/sanitizeTailwindOverrides.ts",
    "./src/types/brandTheme.ts",
    "./src/themes/**/*.ts",
    "./src/types/theme.ts",
  ],
  safelist: [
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
    {
      pattern: /^shadow(-(sm|md|lg|xl|2xl|none|inner|elegant|glow))?$/,
    },
    {
      pattern: /^-?rotate-(0|1|2|3|6|12|45|90|180)$/,
    },
    {
      pattern: /^-?skew-(x|y)-(0|1|2|3|6|12)$/,
    },
    {
      pattern: /^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black|sans|heading|serif|mono)$/,
    },
    {
      pattern: /^tracking-(tighter|tight|normal|wide|wider|widest)$/,
    },
    {
      pattern: /^ring(-(0|1|2|4|8|inset|ring|primary|accent|foreground|background|muted|border))?$/,
    },
  ],
} satisfies Config;
