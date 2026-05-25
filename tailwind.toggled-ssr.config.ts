import type { Config } from "tailwindcss";
import base from "./tailwind.config";

/** Narrow content scan for Toggled SSR export CSS (keeps edge bundle CSS small). */
export default {
  ...base,
  content: [
    "./src/components/templates/**/*.{ts,tsx}",
    "./src/server/**/*.{ts,tsx}",
    "./src/lib/utils.ts",
    "./src/themes/**/*.ts",
    "./src/types/theme.ts",
  ],
} satisfies Config;
