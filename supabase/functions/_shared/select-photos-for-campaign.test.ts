import assert from 'node:assert/strict';
import {
  createCampaignImagePickState,
  filterUsableWorkPhotoAssets,
  isExcludedFromPhotoPool,
  isUsableWorkPhotoTags,
  pickImageForSlot,
  selectPhotosForCampaign,
} from './select-photos-for-campaign.ts';
import { canonicalBrandAssetKey } from './brand-asset-rules.ts';

const publicUrl =
  'https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/public/brand-assets/workspace-a/style-references/look.png';
const signedUrlA =
  'https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/sign/brand-assets/workspace-a/style-references/look.png?token=aaa';
const signedUrlB =
  'https://wqnjrsipcxuzpbdrvelt.supabase.co/storage/v1/object/sign/brand-assets/workspace-a/style-references/look.png?token=bbb#preview';

assert.equal(canonicalBrandAssetKey(publicUrl), 'brand-assets/workspace-a/style-references/look.png');
assert.equal(canonicalBrandAssetKey(signedUrlA), canonicalBrandAssetKey(publicUrl));
assert.equal(canonicalBrandAssetKey(signedUrlB), canonicalBrandAssetKey(publicUrl));
assert.equal(
  canonicalBrandAssetKey('https://cdn.example.com/path/image.jpg?sig=123#hash'),
  'https://cdn.example.com/path/image.jpg',
);

assert.equal(isExcludedFromPhotoPool(['style_reference']), true);
assert.equal(isExcludedFromPhotoPool(['good_example', 'soft']), true);
assert.equal(isExcludedFromPhotoPool(['logo']), true);
assert.equal(isExcludedFromPhotoPool(['logo_or_ad']), true);
assert.equal(isExcludedFromPhotoPool(['nail_set', 'soft']), false);
assert.equal(isUsableWorkPhotoTags(['nail_set', 'soft']), true);
assert.equal(isUsableWorkPhotoTags(['nail_closeup', 'minimal']), true);
assert.equal(isUsableWorkPhotoTags(['hand_lifestyle', 'soft']), true);
assert.equal(isUsableWorkPhotoTags(['recent_work']), true);
assert.equal(isUsableWorkPhotoTags(['salon_interior']), false);
assert.equal(isUsableWorkPhotoTags(['team_photo', 'soft']), false);
assert.equal(isUsableWorkPhotoTags(['portrait', 'soft']), false);
assert.equal(isUsableWorkPhotoTags(['reception', 'minimal']), false);
assert.equal(isUsableWorkPhotoTags(['product_shelf', 'minimal']), false);
assert.equal(isUsableWorkPhotoTags(['context_only', 'minimal']), false);
assert.equal(isUsableWorkPhotoTags(['good_example', 'nail_set']), false);

const images = [
  'https://example.com/style-ref.jpg',
  'https://example.com/legacy-logo.png',
  'https://example.com/good-example.jpg',
  'https://example.com/nails.jpg',
  'https://example.com/hand.jpg',
  'https://example.com/salon.jpg',
];

const selected = selectPhotosForCampaign(
  images,
  ['style_reference', 'logo', 'good_example', 'lifestyle', 'lifestyle', 'salon_interior'],
  [
    ['style_reference'],
    ['logo'],
    ['good_example'],
    ['nail_set', 'soft'],
    ['hand_lifestyle'],
    ['salon_interior', 'minimal'],
  ],
  'new_service_launch',
  'New service launch',
  { max: 6 },
);

assert.deepEqual(selected, [
  'https://example.com/nails.jpg',
  'https://example.com/hand.jpg',
]);

const weeklyAssets = filterUsableWorkPhotoAssets(
  images,
  ['style_reference', 'logo', 'good_example', 'recent_work', 'lifestyle', 'salon_interior'],
  [
    ['style_reference'],
    ['logo'],
    ['good_example'],
    ['nail_set', 'soft'],
    ['hand_lifestyle'],
    ['salon_interior', 'minimal'],
  ],
);

assert.deepEqual(weeklyAssets.images, [
  'https://example.com/nails.jpg',
  'https://example.com/hand.jpg',
]);
assert.deepEqual(weeklyAssets.legacy, ['recent_work', 'lifestyle']);
assert.deepEqual(weeklyAssets.v2Json, [
  ['nail_set', 'soft'],
  ['hand_lifestyle'],
]);

const state = createCampaignImagePickState();
const picked = pickImageForSlot(
  images,
  new Map([
    ['https://example.com/style-ref.jpg', ['style_reference']],
    ['https://example.com/legacy-logo.png', ['logo']],
    ['https://example.com/good-example.jpg', ['good_example']],
    ['https://example.com/nails.jpg', ['nail_set', 'soft']],
    ['https://example.com/hand.jpg', ['hand_lifestyle']],
    ['https://example.com/salon.jpg', ['salon_interior', 'minimal']],
  ]),
  ['nail_set', 'hand_lifestyle'],
  state,
  new Set(),
);

assert.equal(picked, 'https://example.com/nails.jpg');

console.log('select-photos-for-campaign tests passed');
