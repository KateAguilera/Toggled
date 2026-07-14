/**
 * Demo URLs and copy for Toggled template previews (onboarding, FeedPreview).
 * Not backend layout_template values.
 */
import type { ToggledLayoutId } from "@/lib/toggledLayoutRegistry";

export type ToggledDemoLayout = {
  title: string;
  subtitle: string;
  type: ToggledLayoutId;
  image: string;
};

export const TOGGLED_DEMO_LAYOUTS: ToggledDemoLayout[] = [
  {
    title: "Hero Campaign",
    subtitle: "seasonal campaign launch",
    type: "hero",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2",
  },
  {
    title: "Editorial Split",
    subtitle: "luxury beauty storytelling",
    type: "split",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/0c15b49f-3eff-4b26-9897-a409c982df19",
  },
  {
    title: "Typography Post",
    subtitle: "minimal quote graphics",
    type: "type",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/02df7b8d-3c97-4037-ace7-fc2b614d6bb3",
  },
  {
    title: "Moodboard Grid",
    subtitle: "collage aesthetic layouts",
    type: "grid",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/ac43593e-b455-4c10-9596-2d98fd7c6d59",
  },
  {
    title: "Promo Card",
    subtitle: "new client offer posts",
    type: "promo",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/432e80ac-f608-42cb-9f7f-37781ad79d85",
  },
  {
    title: "Quote Post",
    subtitle: "editorial text moments",
    type: "quote",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/bc718af3-65e2-4ea9-9d10-236011de1905",
  },
  {
    title: "Work Photo",
    subtitle: "photo-first result posts",
    type: "photo",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2",
  },
  {
    title: "Slot Board",
    subtitle: "appointment availability",
    type: "slots",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/0c15b49f-3eff-4b26-9897-a409c982df19",
  },
  {
    title: "Treatment Spotlight",
    subtitle: "service benefits and CTA",
    type: "treatment",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/432e80ac-f608-42cb-9f7f-37781ad79d85",
  },
  {
    title: "Result Proof",
    subtitle: "before-after or detail proof",
    type: "proof",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/ac43593e-b455-4c10-9596-2d98fd7c6d59",
  },
  {
    title: "Checklist",
    subtitle: "holiday prep or service list",
    type: "checklist",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/02df7b8d-3c97-4037-ace7-fc2b614d6bb3",
  },
  {
    title: "Gift Voucher",
    subtitle: "premium voucher campaign",
    type: "voucher",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/bc718af3-65e2-4ea9-9d10-236011de1905",
  },
  {
    title: "Notice",
    subtitle: "price or policy updates",
    type: "notice",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/0c15b49f-3eff-4b26-9897-a409c982df19",
  },
  {
    title: "Service Menu",
    subtitle: "mini menu or explainer",
    type: "menu",
    image: "https://d3p3fw3rutb1if.cloudfront.net/photos/432e80ac-f608-42cb-9f7f-37781ad79d85",
  },
];

export const TOGGLED_DEMO_GRID_IMAGES = [
  "https://d3p3fw3rutb1if.cloudfront.net/photos/ac43593e-b455-4c10-9596-2d98fd7c6d59",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/02df7b8d-3c97-4037-ace7-fc2b614d6bb3",
] as const;
