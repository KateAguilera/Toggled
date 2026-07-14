import assert from "node:assert/strict";
import {
  bucketBrandAssetImagesBySource,
  countUsableWorkPhotos,
  listUsableWorkPhotos,
  pickUsableWorkPhoto,
  sourceRoleForBrandAssetTags,
  tagsForBrandAssetImage,
} from "./brandAssetPhotos";
import {
  canonicalBrandAssetKey,
  isUsableWorkPhotoTags as sharedIsUsableWorkPhotoTags,
  normalizeUploadedWorkPhotoTagsForHeroPool,
} from "../../supabase/functions/_shared/brand-asset-rules.ts";

const publicUrl =
  "https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/public/brand-assets/workspace-a/style-references/look.png";
const signedUrlA =
  "https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/sign/brand-assets/workspace-a/style-references/look.png?token=aaa";
const signedUrlB =
  "https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/sign/brand-assets/workspace-a/style-references/look.png?token=bbb#preview";

assert.equal(canonicalBrandAssetKey(publicUrl), "brand-assets/workspace-a/style-references/look.png");
assert.equal(canonicalBrandAssetKey(signedUrlA), canonicalBrandAssetKey(publicUrl));
assert.equal(canonicalBrandAssetKey(signedUrlB), canonicalBrandAssetKey(publicUrl));
assert.equal(
  canonicalBrandAssetKey("https://cdn.example.com/path/image.jpg?sig=123#hash"),
  "https://cdn.example.com/path/image.jpg",
);

const params = {
  images: [
    "https://example.com/style-ref.jpg",
    "https://example.com/logo.png",
    "https://example.com/salon.jpg",
    "https://example.com/nails.jpg",
    "https://example.com/hand.jpg",
  ],
  imageTags: ["style_reference", "logo", "salon_interior", "recent_work", "lifestyle"],
  imageTagsV2: [
    ["good_example"],
    ["logo_or_ad"],
    ["salon_interior"],
    ["nail_set"],
    ["hand_lifestyle"],
  ],
};

assert.deepEqual(tagsForBrandAssetImage(params, 3), ["recent_work", "nail_set"]);
assert.equal(countUsableWorkPhotos(params), 2);
assert.deepEqual(listUsableWorkPhotos(params), [
  "https://example.com/nails.jpg",
  "https://example.com/hand.jpg",
]);
assert.equal(pickUsableWorkPhoto(params), "https://example.com/nails.jpg");

const buckets = bucketBrandAssetImagesBySource(params);
assert.deepEqual(buckets.style_reference.map((entry) => entry.url), ["https://example.com/style-ref.jpg"]);
assert.deepEqual(buckets.logo_asset.map((entry) => entry.url), ["https://example.com/logo.png"]);
assert.deepEqual(buckets.other_business.map((entry) => entry.url), ["https://example.com/salon.jpg"]);
assert.deepEqual(buckets.nail_work.map((entry) => entry.url), [
  "https://example.com/nails.jpg",
  "https://example.com/hand.jpg",
]);

assert.equal(sourceRoleForBrandAssetTags(["nail_set", "recent_work"]), "nail_work");
assert.equal(sourceRoleForBrandAssetTags(["hand_lifestyle", "soft"]), "nail_work");
assert.equal(sourceRoleForBrandAssetTags(["style_reference"]), "style_reference");
assert.equal(sourceRoleForBrandAssetTags(["brand_logo"]), "logo_asset");
assert.equal(sourceRoleForBrandAssetTags(["salon_interior"]), "other_business");
assert.equal(sourceRoleForBrandAssetTags(["team_photo", "soft"]), "other_business");
assert.equal(sourceRoleForBrandAssetTags(["product_shelf", "minimal"]), "other_business");

assert.deepEqual(
  normalizeUploadedWorkPhotoTagsForHeroPool(["nail_closeup", "soft"]),
  ["nail_closeup", "soft", "recent_work", "work_photo"],
);
assert.deepEqual(
  normalizeUploadedWorkPhotoTagsForHeroPool(["team_photo", "soft"]),
  ["team_photo", "soft", "other_business", "context_only"],
);

for (const tags of [
  ["nail_set", "soft"],
  ["nail_closeup", "minimal"],
  ["hand_lifestyle", "soft"],
  ["recent_work"],
  ["salon_interior"],
  ["team_photo", "soft"],
  ["portrait", "soft"],
  ["reception", "minimal"],
  ["product_shelf", "minimal"],
  ["context_only", "minimal"],
  ["good_example", "nail_set"],
  ["logo_or_ad", "hand_lifestyle"],
]) {
  assert.equal(
    sourceRoleForBrandAssetTags(tags) === "nail_work",
    sharedIsUsableWorkPhotoTags(tags),
    `frontend source role must match shared usable-photo rule for ${tags.join(",")}`,
  );
}

assert.equal(
  countUsableWorkPhotos({
    images: ["https://example.com/only-reference.jpg", "https://example.com/only-logo.png"],
    imageTags: ["style_reference", "logo"],
    imageTagsV2: [["style_reference"], ["logo_or_ad"]],
  }),
  0,
);

assert.equal(
  pickUsableWorkPhoto({
    images: ["https://example.com/fallback.jpg"],
    imageTags: ["style_reference"],
    imageTagsV2: [["style_reference"]],
  }),
  "",
);

console.log("brandAssetPhotos tests passed");
