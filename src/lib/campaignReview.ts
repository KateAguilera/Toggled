import {
  mergeToggledFieldsFromCreative,
  type CreativeRowForToggled,
} from "@/lib/toggledFields";

export type CreativeReviewStatus = "needs_review" | "approved" | "posted";

export type ReviewCreativeLike = {
  caption_text?: string | null;
  created_at?: string | null;
  description_text?: string | null;
  header_text?: string | null;
  layout_type?: string | null;
  posted_at?: string | null;
  review_status?: string | null;
};

export type ReviewCampaignLike = {
  preset_id?: string | null;
};

export type PackDisplayCampaignLike = {
  campaign_angle?: string | null;
  campaign_context?: string | null;
  created_at?: string | null;
  creative_direction?: string | null;
  description?: string | null;
  offer_details?: string | null;
  title?: string | null;
  trend_context?: string | null;
};

export type PackDisplayDetails = {
  title: string;
  createdAtLabel: string | null;
  countsLabel: string;
  goal: string | null;
  focus: string | null;
  summary: string | null;
  summaryLabel: "Note" | "Brief" | null;
  contextSummary: string | null;
};

export type PackProgress = {
  total: number;
  needsReview: number;
  approved: number;
  posted: number;
  captions: number;
  ready: number;
};

function trimmedPhotoUrl(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Resolve the editable review photo without reading the derived ai_html cache. */
export function photoUrlForCreativeReview(creative: CreativeRowForToggled): string {
  const legacyBackgroundUrl = trimmedPhotoUrl(creative.background_image_url);
  if (legacyBackgroundUrl) return legacyBackgroundUrl;

  const canonicalFields = mergeToggledFieldsFromCreative(creative);
  const canonicalImageUrl = trimmedPhotoUrl(canonicalFields?.image);
  if (canonicalImageUrl) return canonicalImageUrl;

  const canonicalImagesUrl = canonicalFields?.images
    ?.map((url) => trimmedPhotoUrl(url))
    .find(Boolean);
  return canonicalImagesUrl || trimmedPhotoUrl(creative.image_a_url);
}

function displayText(value: unknown, maxLength = 96): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
  if (!normalized) return null;
  if (normalized.length <= maxLength) return normalized;

  const clipped = normalized.slice(0, maxLength - 1).trimEnd();
  const lastSpace = clipped.lastIndexOf(" ");
  const safeClip = lastSpace >= Math.floor(maxLength * 0.6) ? clipped.slice(0, lastSpace) : clipped;
  return `${safeClip}…`;
}

function contextValue(raw: string | null | undefined, label: string): string | null {
  if (!raw) return null;
  const prefix = `${label.toLowerCase()}:`;
  const line = raw
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find((part) => part.toLowerCase().startsWith(prefix));
  return line ? displayText(line.slice(prefix.length)) : null;
}

function sameDisplayText(left: string | null, right: string | null): boolean {
  if (!left || !right) return false;
  return left.toLocaleLowerCase() === right.toLocaleLowerCase();
}

function firstDistinct(candidates: Array<string | null>, comparedWith: Array<string | null>): string | null {
  return candidates.find((candidate) => candidate && !comparedWith.some((value) => sameDisplayText(candidate, value))) ?? null;
}

export function formatPackCreatedAt(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function buildPackDisplayDetails(
  campaign: PackDisplayCampaignLike,
  counts: { postCount: number; captionCount: number },
): PackDisplayDetails {
  const title = displayText(campaign.title, 140) ?? "Saved pack";
  const contextGoal = contextValue(campaign.campaign_context, "User goals");
  const contextFocus = contextValue(campaign.campaign_context, "Content focus");
  const contextNote = contextValue(campaign.campaign_context, "Owner notes");
  const savedOffer = displayText(campaign.offer_details);
  const campaignAngle = displayText(campaign.campaign_angle);

  const goal = firstDistinct([contextGoal, savedOffer, campaignAngle], [title]);
  const focus = firstDistinct([contextFocus], [title, goal]);
  const note = firstDistinct([contextNote], [title, goal, focus]);
  const brief = firstDistinct(
    [
      displayText(campaign.description),
      displayText(campaign.trend_context),
      displayText(campaign.creative_direction),
    ],
    [title, goal, focus, note],
  );
  const summary = note ?? brief;
  const summaryLabel = note ? "Note" : brief ? "Brief" : null;
  const postCount = Number.isFinite(counts.postCount) ? Math.max(0, Math.floor(counts.postCount)) : 0;
  const captionCount = Number.isFinite(counts.captionCount) ? Math.max(0, Math.floor(counts.captionCount)) : 0;
  const countsLabel = `${postCount} post${postCount === 1 ? "" : "s"} · ${captionCount} caption${captionCount === 1 ? "" : "s"}`;
  const contextSummary = [
    goal ? `Goal: ${goal}` : null,
    focus ? `Focus: ${focus}` : null,
    summary && summaryLabel ? `${summaryLabel}: ${summary}` : null,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" · ") || null;

  return {
    title,
    createdAtLabel: formatPackCreatedAt(campaign.created_at),
    countsLabel,
    goal,
    focus,
    summary,
    summaryLabel,
    contextSummary,
  };
}

export function captionForCreative(creative: ReviewCreativeLike): string {
  return (
    creative.caption_text?.trim() ||
    [creative.header_text, creative.description_text].filter(Boolean).join("\n\n").trim()
  );
}

export function hasCaption(creative: ReviewCreativeLike): boolean {
  return captionForCreative(creative).length > 0;
}

export function reviewStatusForCreative(creative: ReviewCreativeLike): CreativeReviewStatus {
  if (creative.review_status === "posted") return "posted";
  if (creative.review_status === "approved") return "approved";
  return "needs_review";
}

export function reviewStatusLabel(status: CreativeReviewStatus): string {
  if (status === "posted") return "Posted";
  if (status === "approved") return "Approved";
  return "Needs review";
}

export function reviewStatusClassName(status: CreativeReviewStatus): string {
  if (status === "posted") return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
  if (status === "approved") return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  return "bg-muted text-muted-foreground";
}

export function captionStatusLabel(creative: ReviewCreativeLike): string {
  return hasCaption(creative) ? "Caption ready" : "Needs caption";
}

export function postRoleLabel(creative: ReviewCreativeLike, index: number): string {
  const header = creative.header_text?.trim();
  if (header) return header;
  const layout = creative.layout_type?.replace(/^toggled:/, "").replace(/[-_:]+/g, " ").trim();
  if (layout) return layout.charAt(0).toUpperCase() + layout.slice(1);
  return `Post ${index + 1}`;
}

export function suggestedPostDay(campaign: ReviewCampaignLike | null, index: number, total: number): string {
  const preset = campaign?.preset_id ?? "";
  const weeklyThree = ["Mon", "Wed", "Fri"];
  const weeklyFour = ["Mon", "Tue", "Thu", "Sat"];
  const weeklyFive = ["Mon", "Tue", "Wed", "Fri", "Sun"];

  if (preset === "weekly_content_3") return weeklyThree[index] ?? `Post ${index + 1}`;
  if (preset === "weekly_content_4") return weeklyFour[index] ?? `Post ${index + 1}`;
  if (preset === "this_weeks_content") return weeklyFive[index] ?? `Post ${index + 1}`;
  if (preset.startsWith("weekly_content")) {
    const weekly = total <= 3 ? weeklyThree : total === 4 ? weeklyFour : weeklyFive;
    return weekly[index] ?? `Post ${index + 1}`;
  }

  return `Post ${index + 1}`;
}

export function packProgress(creatives: ReviewCreativeLike[]): PackProgress {
  return creatives.reduce<PackProgress>(
    (progress, creative) => {
      const status = reviewStatusForCreative(creative);
      progress.total += 1;
      if (status === "posted") progress.posted += 1;
      else if (status === "approved") progress.approved += 1;
      else progress.needsReview += 1;
      if (hasCaption(creative)) progress.captions += 1;
      progress.ready = progress.approved + progress.posted;
      return progress;
    },
    { total: 0, needsReview: 0, approved: 0, posted: 0, captions: 0, ready: 0 },
  );
}
