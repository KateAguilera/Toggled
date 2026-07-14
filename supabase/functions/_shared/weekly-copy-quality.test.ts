import assert from 'node:assert/strict';
import {
  areCaptionsNearDuplicate,
  buildWeeklyFallbackCopy,
  findWeeklyCopyIssues,
  isOnlyInternalPlanningValue,
  resolveDistinctWeeklyCaptions,
  resolveWeeklyCopyText,
  selectGroundedAdviceContext,
  validateWeeklyPackCopy,
  type WeeklyPostCopyInput,
} from './weekly-copy-quality.ts';

const rejectedPlaceholders = [
  'A recent result that shows the finish clients can expect.',
  'A timely colour, trend, or seasonal booking angle.',
  'Helpful guidance that makes the appointment feel easy.',
];

for (const placeholder of rejectedPlaceholders) {
  assert.ok(findWeeklyCopyIssues(placeholder).includes('placeholder'), placeholder);
}
const replacedPlaceholder = resolveWeeklyCopyText(
  rejectedPlaceholders[0],
  'Real nail work, created here.',
);
assert.equal(replacedPlaceholder.usedFallback, true);
assert.equal(replacedPlaceholder.text, 'Real nail work, created here.');

assert.ok(
  findWeeklyCopyIssues('This is a good moment to use: Fill quiet slots.').includes('internal_language'),
);
assert.ok(findWeeklyCopyIssues('Content focus: Booking and Proof.').includes('internal_language'));
assert.ok(findWeeklyCopyIssues('Get new clients').includes('internal_language'));
assert.equal(isOnlyInternalPlanningValue('Fill quiet slots'), true);
assert.equal(isOnlyInternalPlanningValue('Fill quiet slots, Build trust'), true);
assert.equal(isOnlyInternalPlanningValue('Fill Tuesday 2pm and Friday 10am'), false);

const repeatedCaption = 'Tuesday at 2pm is available. Book via the link.';
assert.equal(areCaptionsNearDuplicate(repeatedCaption, repeatedCaption), true);
assert.equal(
  areCaptionsNearDuplicate(
    'Tuesday at 2pm is available for a BIAB appointment. Book via the link.',
    'A BIAB appointment is available Tuesday at 2pm. Use the booking link.',
  ),
  true,
);
assert.equal(
  areCaptionsNearDuplicate(
    'Tuesday at 2pm is available for a BIAB appointment.',
    'Save this pink chrome set as inspiration for your next visit.',
  ),
  false,
);

const fallbackContext = {
  brandName: 'Luna Nails',
  serviceName: 'BIAB infill',
  servicePrice: 'from GBP 38',
  quietPeriods: 'Tuesday 2pm and Friday 10am',
  bookingLink: 'https://book.example.com/luna',
  defaultCta: 'Book via the link',
  currentOffer: '',
  proofPoint: 'Clients return for the careful finish.',
  groundedAdvice: 'Use cuticle oil daily.',
};

const fallbackRoles: WeeklyPostCopyInput[] = [
  { postType: 'availability_or_booking_post' },
  { postType: 'image_led_nail_work_post' },
  { postType: 'service_spotlight_post' },
  { postType: 'service_price_or_policy_post' },
  { postType: 'testimonial_or_proof_post' },
  { postType: 'seasonal_or_trend_post' },
  { postType: 'aftercare_or_educational_post' },
];
const roleFallbacks = fallbackRoles.map((role, index) => buildWeeklyFallbackCopy(role, fallbackContext, index));

assert.match(roleFallbacks[0].caption, /Tuesday 2pm and Friday 10am/i);
assert.match(roleFallbacks[1].caption, /sets created|nail work|real work/i);
assert.match(roleFallbacks[2].caption, /BIAB infill is available to book/i);
assert.match(roleFallbacks[3].caption, /Available from GBP 38/i);
assert.match(roleFallbacks[4].caption, /careful finish/i);
assert.match(roleFallbacks[5].caption, /nail idea|inspiration|next (?:set|appointment)/i);
assert.match(roleFallbacks[6].caption, /Use cuticle oil daily/i);
assert.doesNotMatch(roleFallbacks[3].caption, /from from/i);

const roleProblems = validateWeeklyPackCopy(
  roleFallbacks.slice(0, 4).map((copy) => ({
    header: copy.header,
    description: copy.description,
    cta: copy.cta,
    caption: copy.caption,
  })),
  { groundedAdvice: fallbackContext.groundedAdvice },
);
assert.deepEqual(roleProblems, []);

const fivePostFallbacks = [
  'image_led_nail_work_post',
  'availability_or_booking_post',
  'availability_or_booking_post',
  'image_led_nail_work_post',
  'availability_or_booking_post',
].map((postType, index) => buildWeeklyFallbackCopy({ postType }, fallbackContext, index));
assert.deepEqual(
  validateWeeklyPackCopy(
    fivePostFallbacks.map((copy) => ({
      header: copy.header,
      description: copy.description,
      cta: copy.cta,
      caption: copy.caption,
    })),
    { groundedAdvice: fallbackContext.groundedAdvice },
  ),
  [],
);

const internalGoalFallback = buildWeeklyFallbackCopy(
  { postType: 'availability_or_booking_post' },
  { ...fallbackContext, currentOffer: 'Fill quiet slots' },
);
assert.doesNotMatch(internalGoalFallback.caption, /fill quiet slots|good moment to use/i);

const noPolicyEducationFallback = buildWeeklyFallbackCopy(
  { postType: 'aftercare_or_educational_post' },
  { ...fallbackContext, groundedAdvice: '' },
);
assert.match(noPolicyEducationFallback.caption, /BIAB infill is available to book/i);
assert.doesNotMatch(noPolicyEducationFallback.caption, /aftercare|product-free|cuticle oil|removal/i);

const unsafeAdvice = 'Arrive with clean, product-free nails before your infill.';
assert.ok(findWeeklyCopyIssues(unsafeAdvice).includes('unsupported_advice'));
assert.ok(
  !findWeeklyCopyIssues(unsafeAdvice, { groundedAdvice: unsafeAdvice }).includes('unsupported_advice'),
);
assert.ok(
  findWeeklyCopyIssues('Avoid water for 24 hours.', { groundedAdvice: 'Use cuticle oil daily.' })
    .includes('unsupported_advice'),
);
assert.ok(
  findWeeklyCopyIssues(
    'Arrive with clean, product-free nails and use cuticle oil daily.',
    { groundedAdvice: 'Arrive with clean, product-free nails.' },
  ).includes('unsupported_advice'),
);
assert.ok(findWeeklyCopyIssues('Keep your nails dry for 24 hours.').includes('unsupported_advice'));
assert.ok(
  !findWeeklyCopyIssues(
    'Keep your nails dry for 24 hours.',
    { groundedAdvice: 'Keep your nails dry for 24 hours.' },
  ).includes('unsupported_advice'),
);

const selectedAdvice = selectGroundedAdviceContext([
  'Fill quiet slots',
  'Use the closest available weekly pack preset.',
  'Owner notes: Use cuticle oil daily.',
  'Booking lead time: 2 weeks',
]);
assert.match(selectedAdvice, /cuticle oil/i);
assert.match(selectedAdvice, /2 weeks/i);
assert.doesNotMatch(selectedAdvice, /fill quiet slots/i);
assert.doesNotMatch(selectedAdvice, /closest available weekly pack/i);
assert.doesNotMatch(selectedAdvice, /owner notes/i);

const duplicateResolution = resolveDistinctWeeklyCaptions(
  [
    { candidate: repeatedCaption, fallback: roleFallbacks[0].caption },
    { candidate: repeatedCaption, fallback: roleFallbacks[1].caption },
  ],
  { groundedAdvice: fallbackContext.groundedAdvice },
);
assert.equal(duplicateResolution[0].usedFallback, false);
assert.equal(duplicateResolution[1].usedFallback, true);
assert.ok(duplicateResolution[1].reasons.includes('duplicate'));
assert.equal(areCaptionsNearDuplicate(duplicateResolution[0].text, duplicateResolution[1].text), false);

const invalidPack = validateWeeklyPackCopy([
  {
    header: 'Recent result',
    description: rejectedPlaceholders[0],
    cta: 'Book similar',
    caption: repeatedCaption,
  },
  {
    header: 'Another result',
    description: 'Real nail work, created here.',
    cta: 'Save this set',
    caption: repeatedCaption,
  },
]);
assert.ok(invalidPack.some((problem) => problem.field === 'description' && problem.issues.includes('placeholder')));
assert.ok(invalidPack.some((problem) => problem.field === 'caption' && problem.issues.includes('duplicate')));

console.log('weekly-copy-quality tests passed');
