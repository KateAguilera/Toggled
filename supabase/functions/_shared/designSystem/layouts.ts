export type RendererType = "svgTemplate" | "layerTemplate" | "publicTemplate";

export interface LayoutDefinition {
  id: string;
  title: string;
  vibe_tags: Array<"clean" | "luxury" | "girly">;
  renderer: {
    type: RendererType;
    templateId: string;
  };
}

export const layouts: LayoutDefinition[] = [
  {
    id: "offer_post",
    title: "Offer Post",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:new-client-starter:post_1_offer" },
  },
  {
    id: "includes_post",
    title: "Includes Post",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:new-client-starter:post_2_includes" },
  },
  {
    id: "proof_post",
    title: "Proof Post",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:new-client-starter:post_3_proof" },
  },
  {
    id: "lastcall_post",
    title: "Last Call Post",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:new-client-starter:post_4_lastcall" },
  },
  {
    id: "offer_story",
    title: "Offer Story",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:new-client-starter:story_1_offer" },
  },
  {
    id: "feed_promo_feature",
    title: "Promo Feature",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_promo_feature" },
  },
  {
    id: "feed_photo_stack_3",
    title: "Photo Showcase",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_photo_stack_3" },
  },
  {
    id: "feed_grid3_collage_editorial",
    title: "Nail Art Focus",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_grid3_collage_editorial" },
  },
  {
    id: "feed_grid2_collage",
    title: "Layout List",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_grid2_collage" },
  },
  {
    id: "feed_review_overlay",
    title: "Review Photo",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_review_overlay" },
  },
  {
    id: "feed_before_after_split",
    title: "Service Breakdown Split",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_before_after_split" },
  },
  {
    id: "feed_photo_spotlight_minimal",
    title: "Announcement",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_photo_spotlight_minimal" },
  },
  {
    id: "layout_story_photo",
    title: "Story Photo",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "svgTemplate", templateId: "layout_story_photo" },
  },
  {
    id: "layout_story_availability",
    title: "Story Availability",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "svgTemplate", templateId: "layout_story_availability" },
  },
  {
    id: "layout_story_urgency",
    title: "Story Urgency",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "svgTemplate", templateId: "layout_story_urgency" },
  },
  {
    id: "feed_booking_nudge_sticker_corner",
    title: "Urgency",
    vibe_tags: ["clean", "luxury", "girly"],
    renderer: { type: "publicTemplate", templateId: "public:design-system:feed_booking_nudge_sticker_corner" },
  },
];

