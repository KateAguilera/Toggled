/**
 * Weekly Pack Definitions
 *
 * A WeeklyPack describes the 7 slots (5 feed + 2 story) that make up
 * one week of content.  Each slot maps to a set of allowed template IDs
 * so the UI can offer a filtered "Swap layout" picker.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SlotFormat = "feed" | "story";

export interface SlotDefinition {
  /** Unique identifier for this slot within the pack, e.g. "feed_spotlight" */
  slot_id: string;
  /** Whether this is a feed or story slot */
  format: SlotFormat;
  /** Links to a postTypes.ts post type for copy template resolution */
  post_type_id: string;
  /** The template used when generating the default week */
  default_template_id: string;
  /** Full list of template IDs the user may swap to (includes the default) */
  allowed_template_ids: string[];
}

export interface WeeklyPack {
  id: string;
  name: string;
  type: "weekly";
  slots: SlotDefinition[];
}

// ---------------------------------------------------------------------------
// Data – weekly_photo_first_v1
// ---------------------------------------------------------------------------

export const WEEKLY_PHOTO_FIRST_V1: WeeklyPack = {
  id: "weekly_photo_first_v1",
  name: "Weekly Pack",
  type: "weekly",
  slots: [
    {
      slot_id: "feed_spotlight",
      format: "feed",
      post_type_id: "showcase",
      default_template_id: "feed_photo_spotlight_minimal",
      allowed_template_ids: [
        "feed_photo_spotlight_minimal",
        "feed_01_spotlight_polaroid",
        "feed_01_spotlight_noframe_label",
      ],
    },
    {
      slot_id: "feed_grid2",
      format: "feed",
      post_type_id: "showcase",
      default_template_id: "feed_02_grid2_sidebyside",
      allowed_template_ids: [
        "feed_02_grid2_sidebyside",
        "feed_02_grid2_stacked",
        "feed_grid2_collage",
      ],
    },
    {
      slot_id: "feed_grid3",
      format: "feed",
      post_type_id: "tip",
      default_template_id: "feed_03_grid3_hero_left",
      allowed_template_ids: [
        "feed_03_grid3_hero_left",
        "feed_03_grid3_equal",
        "feed_grid3_collage_editorial",
      ],
    },
    {
      slot_id: "feed_before_after",
      format: "feed",
      post_type_id: "review",
      default_template_id: "feed_04_beforeafter_side_labels",
      allowed_template_ids: [
        "feed_04_beforeafter_side_labels",
        "feed_04_beforeafter_stack_labels",
      ],
    },
    {
      slot_id: "feed_booking",
      format: "feed",
      post_type_id: "urgency",
      default_template_id: "feed_booking_nudge_sticker_corner",
      allowed_template_ids: [
        "feed_booking_nudge_sticker_corner",
        "feed_05_booking_cta_bar",
        "feed_05_booking_slots_panel",
      ],
    },
    {
      slot_id: "story_bts",
      format: "story",
      post_type_id: "showcase",
      default_template_id: "story_01_bts_label_top",
      allowed_template_ids: [
        "story_01_bts_label_top",
        "story_01_bts_label_timestamp",
        "story_bts_phone_frame",
      ],
    },
    {
      slot_id: "story_slots",
      format: "story",
      post_type_id: "availability",
      default_template_id: "story_02_slots_week",
      allowed_template_ids: [
        "story_02_slots_week",
        "story_02_slots_day",
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const WEEKLY_PACKS: Record<string, WeeklyPack> = {
  [WEEKLY_PHOTO_FIRST_V1.id]: WEEKLY_PHOTO_FIRST_V1,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Look up a weekly pack by its id. */
export function getWeeklyPackById(id: string): WeeklyPack | undefined {
  return WEEKLY_PACKS[id];
}

/** Get a specific slot definition from a pack. */
export function getSlotDefinition(
  packId: string,
  slotId: string,
): SlotDefinition | undefined {
  const pack = WEEKLY_PACKS[packId];
  if (!pack) return undefined;
  return pack.slots.find((s) => s.slot_id === slotId);
}

/** Return the allowed template IDs for a given slot (empty array if not found). */
export function getAllowedTemplatesForSlot(
  packId: string,
  slotId: string,
): string[] {
  return getSlotDefinition(packId, slotId)?.allowed_template_ids ?? [];
}
