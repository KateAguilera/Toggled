#!/usr/bin/env node
/**
 * Builds `supabase/functions/_dist/toggled-ssr.mjs` (React SSR for Toggled) and
 * `toggled-export.css` (Tailwind, content-scanned to templates + server entry only).
 */
import * as esbuild from "esbuild";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const distDir = path.join(root, "supabase/functions/_dist");
const cssOut = path.join(distDir, "toggled-export.css");
const jsOut = path.join(distDir, "toggled-ssr.mjs");

fs.mkdirSync(distDir, { recursive: true });

execSync(
  "npx tailwindcss -c tailwind.toggled-ssr.config.ts -i ./src/server/toggled-ssr-input.css -o ./supabase/functions/_dist/toggled-export.css --minify",
  { cwd: root, stdio: "inherit" },
);

const css = fs.readFileSync(cssOut, "utf8");

await esbuild.build({
  entryPoints: [path.join(root, "src/server/toggled-ssr-entry.ts")],
  outfile: jsOut,
  bundle: true,
  platform: "neutral",
  format: "esm",
  jsx: "automatic",
  conditions: ["browser", "deno", "worker"],
  mainFields: ["browser", "module", "main"],
  define: {
    "process.env.NODE_ENV": '"production"',
    __TOGGLED_EXPORT_CSS__: JSON.stringify(css),
  },
  alias: {
    "@": path.join(root, "src"),
  },
});

console.log("Built", jsOut, "and", cssOut);
