export interface CopyTemplates {
  slots: Record<string, string[]>;
  captions: string[];
}

export interface PostTypeDefinition {
  id: string;
  title: string;
  requiredFields: string[];
  allowedLayoutIds: string[];
  copyTemplates: CopyTemplates;
}

export const postTypes: PostTypeDefinition[] = [
  {
    id: "showcase",
    title: "Showcase",
    requiredFields: ["services"],
    allowedLayoutIds: ["feed_promo_feature", "feed_photo_stack_3", "feed_grid3_collage_editorial"],
    copyTemplates: {
      slots: {
        headline1: ["Fresh nails", "New set", "Nail goals"],
        primary1: ["{{service_1}}", "{{service_2}}"],
        cta1: ["Book now", "Tap here"],
      },
      captions: [
        "Explore our signature services and find your next favorite.",
        "Ready to book? {{booking_method}} at {{booking_url}}.",
      ],
    },
  },
  {
    id: "availability",
    title: "Availability",
    requiredFields: ["booking_method", "booking_url"],
    allowedLayoutIds: ["feed_photo_spotlight_minimal", "feed_grid2_collage"],
    copyTemplates: {
      slots: {
        headline1: ["Open", "Book now", "Slots"],
        primary1: ["DM to book", "Tap to claim"],
        cta1: ["Book", "Claim"],
      },
      captions: [
        "Limited availability — {{booking_method}} at {{booking_url}}.",
        "Spots are filling fast. Book now to lock yours in.",
      ],
    },
  },
  {
    id: "price-list",
    title: "Price List",
    requiredFields: ["services"],
    allowedLayoutIds: ["feed_grid2_collage"],
    copyTemplates: {
      slots: {
        headline1: ["Menu", "Prices", "Services"],
        primary1: ["{{service_1}}", "{{service_2}}"],
        cta1: ["Book", "View"],
      },
      captions: [
        "Transparent pricing for every service. Book anytime via {{booking_method}}.",
        "Questions about pricing? Message us anytime.",
      ],
    },
  },
  {
    id: "review",
    title: "Review",
    requiredFields: [],
    allowedLayoutIds: ["feed_review_overlay"],
    copyTemplates: {
      slots: {
        headline1: ["Client love", "5-star review"],
        primary1: ["Loved my results.", "So happy!"],
        cta1: ["Book now", "Try us"],
      },
      captions: [
        "Nothing makes us happier than glowing reviews.",
        "Ready to be next? Book via {{booking_method}}.",
      ],
    },
  },
  {
    id: "tip",
    title: "Tip",
    requiredFields: [],
    allowedLayoutIds: ["feed_photo_stack_3", "feed_grid3_collage_editorial"],
    copyTemplates: {
      slots: {
        headline1: ["Pro tip", "Quick tip", "Nail tip"],
        primary1: ["Small changes matter.", "Try this trick."],
        cta1: ["Save this", "Try this"],
      },
      captions: [
        "Save this tip for later and tag us when you try it.",
        "More tips coming soon — stay tuned.",
      ],
    },
  },
  {
    id: "add-ons",
    title: "Add-ons",
    requiredFields: ["services"],
    allowedLayoutIds: ["feed_photo_stack_3", "feed_grid3_collage_editorial"],
    copyTemplates: {
      slots: {
        headline1: ["Add-on", "Upgrade", "Extra"],
        primary1: ["Add {{service_1}}", "Try {{service_2}}"],
        cta1: ["Ask us", "Upgrade"],
      },
      captions: [
        "Elevate your appointment with a simple add-on.",
        "Message us to customize your visit.",
      ],
    },
  },
  {
    id: "urgency",
    title: "Urgency",
    requiredFields: ["booking_method", "booking_url"],
    allowedLayoutIds: ["feed_booking_nudge_sticker_corner"],
    copyTemplates: {
      slots: {
        headline1: ["Last call", "Final day", "Ends soon"],
        primary1: ["Almost gone", "Ends today"],
        cta1: ["Book now", "Claim"],
      },
      captions: [
        "Last chance — {{booking_method}} at {{booking_url}}.",
        "Offer ends soon. Book today.",
      ],
    },
  },
];

