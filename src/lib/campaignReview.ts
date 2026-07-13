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

export type PackProgress = {
  total: number;
  needsReview: number;
  approved: number;
  posted: number;
  captions: number;
  ready: number;
};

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
