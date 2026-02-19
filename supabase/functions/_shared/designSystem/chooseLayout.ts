import type { LayoutDefinition } from "./layouts.ts";

const VIBE_ORDER = ["clean", "luxury", "girly"] as const;

export function chooseLayout(
  allowedLayoutIds: string[],
  layoutsById: Record<string, LayoutDefinition>,
  vibe?: string | null
): string {
  const orderedLayouts = allowedLayoutIds
    .map((id) => layoutsById[id])
    .filter((layout): layout is LayoutDefinition => Boolean(layout));

  if (orderedLayouts.length === 0) {
    throw new Error("No allowed layouts found for post type");
  }

  if (!vibe) {
    return orderedLayouts[0].id;
  }

  const normalizedVibe = vibe.toLowerCase();
  const vibeMatches = orderedLayouts.filter((layout) =>
    layout.vibe_tags?.includes(normalizedVibe as (typeof VIBE_ORDER)[number])
  );

  const candidates = vibeMatches.length > 0 ? vibeMatches : orderedLayouts;

  if (candidates.length === 1) {
    return candidates[0].id;
  }

  const vibeIndex = VIBE_ORDER.indexOf(normalizedVibe as (typeof VIBE_ORDER)[number]);
  const pickIndex = vibeIndex === -1 ? 0 : vibeIndex % candidates.length;

  return candidates[pickIndex].id;
}

