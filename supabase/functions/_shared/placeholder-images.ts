/**
 * Curated royalty-free placeholders when brand_assets has fewer than 2 usable photos.
 * Tags use the v2 subject+mood taxonomy (plus legacy exclusions where relevant).
 */
export type PlaceholderBrandImage = { url: string; tags: string[] };

const q = '?w=1080&q=80';

/** Distinct Unsplash CDN URLs; tags aligned for campaign matching. */
export const PLACEHOLDER_BRAND_IMAGES: PlaceholderBrandImage[] = [
  {
    url: `https://images.unsplash.com/photo-1519014816548-bcec804aab66${q}`,
    tags: ['nail_set', 'minimal'],
  },
  {
    url: `https://images.unsplash.com/photo-1604654894610-df63bc536371${q}`,
    tags: ['nail_art', 'bold'],
  },
  {
    url: `https://images.unsplash.com/photo-1604654894610-bbe992fd039e${q}`,
    tags: ['nail_set', 'soft'],
  },
  {
    url: `https://images.unsplash.com/photo-1604654894611-fdacf16042ee${q}`,
    tags: ['hand_lifestyle', 'soft'],
  },
  {
    url: `https://images.unsplash.com/photo-1604654894612-cb754135e24c${q}`,
    tags: ['salon_interior', 'minimal'],
  },
  {
    url: `https://images.unsplash.com/photo-1560869715-d06bdf720aa5${q}`,
    tags: ['behind_the_scenes', 'minimal'],
  },
  {
    url: `https://images.unsplash.com/photo-1522337669-fcf91e65aad8${q}`,
    tags: ['nail_closeup', 'dark'],
  },
  {
    url: `https://images.unsplash.com/photo-1596467557649-2c629e7fd64e${q}`,
    tags: ['portrait', 'soft'],
  },
  {
    url: `https://images.unsplash.com/photo-1610992445476-79cec95596ce${q}`,
    tags: ['nail_art', 'dark'],
  },
  {
    url: `https://images.unsplash.com/photo-1632345031435-8727f6897d53${q}`,
    tags: ['product', 'minimal'],
  },
];
