import { strict as assert } from 'node:assert';
import {
  FONT_CLASSIFIER_FALLBACK_FONT_ID,
  type FontClassification,
  normalizeFontClassification,
  reconcileFontClassifications,
  repairFontFamilyId,
} from './font-classifier.ts';

function sample(overrides: Partial<FontClassification>): FontClassification {
  return {
    headingFontId: 'font_dm_sans',
    labelFontId: 'font_dm_sans',
    bodyFontId: 'font_dm_sans',
    headingConfidence: 80,
    labelConfidence: 80,
    bodyConfidence: 80,
    fallbackUsed: false,
    repairedFields: [],
    ...overrides,
  };
}

assert.deepEqual(repairFontFamilyId('font_playfair'), {
  fontId: 'font_playfair',
  repaired: false,
  fallback: false,
});

assert.deepEqual(repairFontFamilyId('Playfair Display'), {
  fontId: 'font_playfair',
  repaired: true,
  fallback: false,
});

assert.deepEqual(repairFontFamilyId('Some Free Text Font'), {
  fontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
  repaired: true,
  fallback: true,
});

const normalized = normalizeFontClassification(`\`\`\`json
{
  "headingFontId": "Playfair Display",
  "labelFontId": "font_montserrat",
  "bodyFontId": "Nonexistent Sans",
  "headingConfidence": 92.4,
  "labelConfidence": 81.1,
  "bodyConfidence": 40,
  "fallbackUsed": false
}
\`\`\``);

assert.equal(normalized.headingFontId, 'font_playfair');
assert.equal(normalized.labelFontId, 'font_montserrat');
assert.equal(normalized.bodyFontId, 'font_dm_sans');
assert.equal(normalized.headingConfidence, 92);
assert.equal(normalized.labelConfidence, 81);
assert.equal(normalized.bodyConfidence, 40);
assert.equal(normalized.fallbackUsed, true);
assert.deepEqual(normalized.repairedFields, ['headingFontId', 'bodyFontId']);

const lowConfidence = normalizeFontClassification({
  headingFontId: 'font_playfair',
  labelFontId: 'font_montserrat',
  bodyFontId: 'font_inter',
  headingConfidence: 15,
  labelConfidence: 39,
  bodyConfidence: 40,
  fallbackUsed: false,
});

assert.equal(lowConfidence.headingFontId, 'font_dm_sans');
assert.equal(lowConfidence.labelFontId, 'font_dm_sans');
assert.equal(lowConfidence.bodyFontId, 'font_inter');
assert.equal(lowConfidence.fallbackUsed, true);
assert.deepEqual(lowConfidence.repairedFields, ['headingFontId', 'labelFontId']);

const reconciledTownhouse = reconcileFontClassifications([
  {
    headingFontId: 'font_bebas',
    labelFontId: 'font_montserrat',
    bodyFontId: 'font_dm_sans',
    headingConfidence: 78,
    labelConfidence: 62,
    bodyConfidence: 35,
    fallbackUsed: true,
    repairedFields: ['bodyFontId'],
  },
  {
    headingFontId: 'font_playfair',
    labelFontId: 'font_montserrat',
    bodyFontId: 'font_dm_sans',
    headingConfidence: 92,
    labelConfidence: 78,
    bodyConfidence: 40,
    fallbackUsed: true,
    repairedFields: [],
  },
  {
    headingFontId: 'font_playfair',
    labelFontId: 'font_montserrat',
    bodyFontId: 'font_dm_sans',
    headingConfidence: 92,
    labelConfidence: 78,
    bodyConfidence: 60,
    fallbackUsed: false,
    repairedFields: [],
  },
]);

assert.equal(reconciledTownhouse.headingFontId, 'font_playfair');
assert.equal(reconciledTownhouse.labelFontId, 'font_montserrat');
assert.equal(reconciledTownhouse.bodyFontId, 'font_dm_sans');
assert.equal(reconciledTownhouse.reconciliationReasons?.headingFontId, 'weighted_category:editorial_serif:184_conf:2_valid');

const messyStrongSerif = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 86 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 35 }),
  sample({ headingFontId: 'font_bebas', headingConfidence: 78 }),
]);

assert.equal(messyStrongSerif.headingFontId, 'font_cormorant');
assert.equal(messyStrongSerif.headingConfidence, 86);
assert.equal(messyStrongSerif.reconciliationReasons?.headingFontId, 'weighted_category:editorial_serif:86_conf:1_valid');

const repeatedCleanSans = reconcileFontClassifications([
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 60 }),
  sample({ headingFontId: 'font_inter', headingConfidence: 60 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 60 }),
  sample({ headingFontId: 'font_cormorant', headingConfidence: 88 }),
]);

assert.equal(repeatedCleanSans.headingFontId, 'font_dm_sans');
assert.equal(repeatedCleanSans.reconciliationReasons?.headingFontId, 'weighted_category:clean_sans:180_conf:3_valid');

const strongSerifBeatsBorderlineSans = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 88 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 42 }),
  sample({ headingFontId: 'font_inter', headingConfidence: 42 }),
]);

assert.equal(strongSerifBeatsBorderlineSans.headingFontId, 'font_cormorant');
assert.equal(strongSerifBeatsBorderlineSans.reconciliationReasons?.headingFontId, 'weighted_category:editorial_serif:88_conf:1_valid');

const singleImageCormorant = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 86 }),
]);

assert.equal(singleImageCormorant.headingFontId, 'font_cormorant');
assert.equal(singleImageCormorant.reconciliationReasons?.headingFontId, 'single_image');

const allLowConfidence = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 36 }),
  sample({ headingFontId: 'font_bebas', headingConfidence: 30 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 20 }),
]);

assert.equal(allLowConfidence.headingFontId, 'font_cormorant');
assert.equal(allLowConfidence.headingConfidence, 36);
assert.equal(allLowConfidence.fallbackUsed, true);
assert.deepEqual(allLowConfidence.repairedFields, ['headingFontId']);
assert.equal(allLowConfidence.reconciliationReasons?.headingFontId, 'single_strongest_low_confidence:font_cormorant:36');

const serifCategoryDisagreement = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 86 }),
  sample({ headingFontId: 'font_playfair', headingConfidence: 80 }),
]);

assert.equal(serifCategoryDisagreement.headingFontId, 'font_cormorant');
assert.equal(serifCategoryDisagreement.reconciliationReasons?.headingFontId, 'weighted_category:editorial_serif:166_conf:2_valid');

const summedConfidenceWithinCategory = reconcileFontClassifications([
  sample({ headingFontId: 'font_inter', headingConfidence: 70 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 65 }),
  sample({ headingFontId: 'font_dm_sans', headingConfidence: 65 }),
]);

assert.equal(summedConfidenceWithinCategory.headingFontId, 'font_dm_sans');
assert.equal(summedConfidenceWithinCategory.headingConfidence, 65);
assert.equal(summedConfidenceWithinCategory.reconciliationReasons?.headingFontId, 'weighted_category:clean_sans:200_conf:3_valid');

const tiedCategoryTotals = reconcileFontClassifications([
  sample({ headingFontId: 'font_cormorant', headingConfidence: 80 }),
  sample({ headingFontId: 'font_bebas', headingConfidence: 80 }),
]);

assert.equal(tiedCategoryTotals.headingFontId, 'font_dm_sans');
assert.equal(tiedCategoryTotals.fallbackUsed, true);
assert.equal(tiedCategoryTotals.reconciliationReasons?.headingFontId, 'tie_no_clear_signal:fallback_font_dm_sans');

console.log('font-classifier tests passed');
