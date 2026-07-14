export type WeeklyCopyIssue =
  | 'empty'
  | 'placeholder'
  | 'internal_language'
  | 'generic_filler'
  | 'unsupported_advice'
  | 'duplicate';

export type WeeklyCopyQualityOptions = {
  groundedAdvice?: string;
};

export type WeeklyFallbackContext = {
  brandName?: string;
  serviceName?: string;
  servicePrice?: string;
  quietPeriods?: string;
  bookingLink?: string;
  defaultCta?: string;
  currentOffer?: string;
  proofPoint?: string;
  groundedAdvice?: string;
};

export type WeeklyPostCopyInput = {
  postType: string;
  role?: string;
  header?: string;
  description?: string;
  cta?: string;
};

export type WeeklyFallbackCopy = {
  header: string;
  description: string;
  cta: string;
  caption: string;
};

export type WeeklyCaptionResolution = {
  text: string;
  usedFallback: boolean;
  reasons: WeeklyCopyIssue[];
};

export type WeeklyPackCopy = {
  header: string;
  description: string;
  cta?: string;
  caption: string;
};

export type WeeklyPackCopyProblem = {
  postIndex: number;
  field: 'header' | 'description' | 'cta' | 'caption';
  issues: WeeklyCopyIssue[];
};

const PLACEHOLDER_PHRASES = [
  'a clear booking prompt for the right appointment',
  'turn fresh work into proof clients can picture on themselves',
  'a helpful tip, trend, or trust-building reminder',
  'make this week easy to book',
  'a recent result that shows the finish clients can expect',
  'a timely colour, trend, or seasonal booking angle',
  'helpful guidance that makes the appointment feel easy',
  'use this post to turn real client results into booking confidence',
  'a few quieter slots are ready to fill',
  'a strong reason to get booked in',
];

const INTERNAL_PLANNING_VALUES = new Set([
  'fill quiet slots',
  'get new clients',
  'promote service',
  'promote a service',
  'look premium',
  'educate clients',
  'build trust',
  'booking',
  'proof',
  'education',
  'personality',
  'trends',
  'offers',
]);

const INTERNAL_LANGUAGE_PATTERNS = [
  /\bthis is a good moment to use\b/i,
  /\bfill quiet slots\b/i,
  /\b(?:get new clients|promote (?:a )?service|look premium|educate clients|build trust)\b/i,
  /\bpreferred content goal\b/i,
  /\bcontent focus\s*:/i,
  /\buser goals?\s*:/i,
  /\b(?:goal|focus)\s*:\s*(?:get new clients|promote (?:a )?service|look premium|educate clients|build trust)\b/i,
  /\bowner[- ]provided details?\b/i,
  /\b(?:owner focus|owner notes|service focus|booking note|user detail|customer detail)\s*:/i,
  /\bcampaign quality context\b/i,
  /\bweekly plan context\b/i,
  /\bcopy_goal\b/i,
  /\bcontent_type\b/i,
  /\bpost role\b/i,
  /\buse this post to\b/i,
];

const GENERIC_FILLER_PATTERNS = [
  /stops? the scroll/i,
  /ready to make a statement/i,
  /\bdive into\b/i,
  /your best look yet/i,
  /quality you can trust/i,
  /let your .* tell (?:the|your) story/i,
  /step into (?:vibrancy|confidence|beauty|your glow)/i,
  /look no further/i,
  /elevate your (?:look|style|beauty|brand|nail game)/i,
  /get inspired/i,
  /\bembrace (?:the )?/i,
  /festive vibes/i,
  /vibes rolling/i,
  /don.?t (?:wait|forget|sleep)/i,
  /\bon point\b/i,
  /beauty prep worth booking/i,
];

const ADVICE_SOURCE_PATTERNS = [
  /\baftercare\b/i,
  /\bprep(?:aration|are)?\b/i,
  /\bproduct[- ]free\b/i,
  /\bcuticle oil\b/i,
  /\bsoak[- ]?off\b/i,
  /\bremoval\b/i,
  /\bmaintenance\b/i,
  /\bbooking lead time\b/i,
  /\b(?:arrive|come) with\b/i,
  /\b(?:avoid|apply|use|wear)\b[^.!?\n]*\b(?:acetone|cream|cuticle|gloves?|heat|nails?|oil|product|spf|water)\b/i,
  /\b(?:keep|protect)\b[^.!?\n]*\b(?:cuticles?|hands?|nails?)\b/i,
  /\binfills?\b.*\b(?:every|after|before|within|weeks?|maintenance|required|recommended)\b/i,
  /\b(?:lasts?|longevity)\b/i,
];

const ADVICE_CLAIM_PATTERNS = [
  /\b(?:arrive|come)\b[^.!?\n]*\b(?:clean|bare|product[- ]free|without product)\b/i,
  /\b(?:use|apply|wear)\b[^.!?\n]*\b(?:cuticle oil|hand cream|spf|gloves?)\b/i,
  /\b(?:keep|protect|file|buff|remove|soak|trim)\b[^.!?\n]*\b(?:acrylic|biab|cuticles?|gel|hands?|nails?|product)\b/i,
  /\bcuticle oil\b[^.!?\n]*\b(?:daily|weekly|helps?|keeps?|prevents?|supports?)\b/i,
  /\bavoid\b/i,
  /\b(?:do not|don'?t|never)\b[^.!?\n]*\b(?:pick|peel|remove|soak|file|cut|use|apply|book)\b/i,
  /\b(?:lasts?|lasting|longevity)\b/i,
  /\b(?:removal|soak[- ]?off)\b[^.!?\n]*\b(?:should|must|need|every|after|before|within|at home|yourself)\b/i,
  /\binfills?\b[^.!?\n]*\b(?:should|must|need|every|after|before|within|days?|weeks?)\b/i,
  /\b(?:prep|aftercare)\b[^.!?\n]*\b(?:tip|steps?|routine|includes?|starts?|should|must|need)\b/i,
];

const SIMILARITY_STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'at', 'be', 'book', 'booking', 'by', 'for', 'from', 'here',
  'in', 'is', 'it', 'link', 'message', 'now', 'of', 'on', 'or', 'the', 'this', 'to',
  'via', 'with', 'you', 'your', 'appointment', 'appointments',
]);

const ADVICE_SUPPORT_STOP_WORDS = new Set([
  ...SIMILARITY_STOP_WORDS,
  'aftercare', 'advice', 'care', 'guidance', 'nail', 'nails', 'prep', 'tip', 'tips',
  'should', 'must', 'need', 'needs', 'use', 'apply', 'avoid', 'before', 'after',
]);

const ADVICE_DETAIL_WORDS = new Set([
  'acetone', 'bare', 'clean', 'cream', 'cuticle', 'daily', 'days', 'file', 'glove', 'gloves',
  'hand', 'hours', 'infill', 'infills', 'maintenance', 'moisturise', 'moisturize', 'monthly',
  'oil', 'peel', 'pick', 'product', 'remove', 'removal', 'soak', 'spf', 'twice', 'water',
  'week', 'weekly', 'weeks',
]);

function compactText(value: string | null | undefined): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function normalisePhrase(value: string): string {
  return compactText(value)
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9£$€]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sentence(value: string): string {
  const trimmed = compactText(value);
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function limitWords(value: string, maxWords: number): string {
  const words = compactText(value).split(/\s+/g).filter(Boolean);
  return words.slice(0, maxWords).join(' ');
}

function firstLine(value: string | null | undefined): string {
  return typeof value === 'string'
    ? value.split(/\n+/g).map((line) => line.trim()).find(Boolean) ?? ''
    : '';
}

function cleanPrice(value: string | null | undefined): string {
  return compactText(value).replace(/^from\s+/i, '');
}

function bookingAction(context: WeeklyFallbackContext, fallback: string): string {
  const cta = compactText(fallback);
  return context.bookingLink
    ? `${sentence(cta)} ${context.bookingLink}`
    : sentence(cta);
}

function meaningfulTokens(value: string): Set<string> {
  const withoutUrls = value.replace(/https?:\/\/\S+/gi, ' ');
  const tokens = normalisePhrase(withoutUrls)
    .split(/\s+/g)
    .filter((token) => token.length >= 3 && !SIMILARITY_STOP_WORDS.has(token));
  return new Set(tokens);
}

function adviceSupportTokens(value: string): Set<string> {
  return new Set(
    normalisePhrase(value)
      .split(/\s+/g)
      .filter((token) => token.length >= 3 && !ADVICE_SUPPORT_STOP_WORDS.has(token)),
  );
}

function adviceFacts(value: string): Set<string> {
  const matches = normalisePhrase(value).match(/\b(?:\d+|daily|weekly|fortnightly|monthly|twice|once|hours?|days?|weeks?)\b/g);
  return new Set(matches ?? []);
}

function adviceDetailTokens(value: string): Set<string> {
  return new Set(
    normalisePhrase(value)
      .split(/\s+/g)
      .filter((token) => ADVICE_DETAIL_WORDS.has(token)),
  );
}

function containsAdviceClaim(value: string): boolean {
  return ADVICE_CLAIM_PATTERNS.some((pattern) => pattern.test(value));
}

function adviceIsGrounded(value: string, groundedAdvice: string): boolean {
  const source = compactText(groundedAdvice);
  if (!source) return false;

  const candidateFacts = adviceFacts(value);
  const sourceFacts = adviceFacts(source);
  if ([...candidateFacts].some((fact) => !sourceFacts.has(fact))) return false;

  const candidateAdviceDetails = adviceDetailTokens(value);
  const sourceAdviceDetails = adviceDetailTokens(source);
  if ([...candidateAdviceDetails].some((detail) => !sourceAdviceDetails.has(detail))) return false;

  const candidateTokens = adviceSupportTokens(value);
  const sourceTokens = adviceSupportTokens(source);
  const overlap = [...candidateTokens].filter((token) => sourceTokens.has(token));
  return overlap.length >= Math.min(2, Math.max(1, candidateTokens.size));
}

export function isOnlyInternalPlanningValue(value: string | null | undefined): boolean {
  const text = compactText(value);
  if (!text) return false;
  const parts = text
    .split(/\s*(?:,|\+|\/|\band\b)\s*/gi)
    .map(normalisePhrase)
    .filter(Boolean);
  return parts.length > 0 && parts.every((part) => INTERNAL_PLANNING_VALUES.has(part));
}

export function selectGroundedAdviceContext(sources: Array<string | null | undefined>): string {
  const lines = sources
    .flatMap((source) => typeof source === 'string' ? source.split(/\n+/g) : [])
    .map((line) => line.trim().replace(
      /^(?:owner focus|owner notes|service focus|booking note|user detail|customer detail):\s*/i,
      '',
    ))
    .filter((line) => line.length > 0)
    .filter((line) => ADVICE_SOURCE_PATTERNS.some((pattern) => pattern.test(line)));
  return [...new Set(lines)].slice(0, 4).join('\n');
}

export function findWeeklyCopyIssues(
  value: string | null | undefined,
  options: WeeklyCopyQualityOptions = {},
): WeeklyCopyIssue[] {
  const text = compactText(value);
  if (!text) return ['empty'];

  const normalised = normalisePhrase(text);
  const issues: WeeklyCopyIssue[] = [];
  if (PLACEHOLDER_PHRASES.some((phrase) => normalised.includes(normalisePhrase(phrase)))) {
    issues.push('placeholder');
  }
  if (isOnlyInternalPlanningValue(text) || INTERNAL_LANGUAGE_PATTERNS.some((pattern) => pattern.test(text))) {
    issues.push('internal_language');
  }
  if (GENERIC_FILLER_PATTERNS.some((pattern) => pattern.test(text))) {
    issues.push('generic_filler');
  }
  if (containsAdviceClaim(text) && !adviceIsGrounded(text, options.groundedAdvice ?? '')) {
    issues.push('unsupported_advice');
  }
  return [...new Set(issues)];
}

export function resolveWeeklyCopyText(
  candidate: string | null | undefined,
  fallback: string,
  options: WeeklyCopyQualityOptions = {},
): { text: string; usedFallback: boolean; reasons: WeeklyCopyIssue[] } {
  const reasons = findWeeklyCopyIssues(candidate, options);
  if (reasons.length === 0) {
    return { text: typeof candidate === 'string' ? candidate.trim() : '', usedFallback: false, reasons: [] };
  }

  const fallbackIssues = findWeeklyCopyIssues(fallback, options);
  if (fallbackIssues.length > 0) {
    throw new Error(`Weekly copy fallback failed validation: ${fallbackIssues.join(', ')}`);
  }
  return { text: fallback.trim(), usedFallback: true, reasons };
}

export function areCaptionsNearDuplicate(first: string, second: string): boolean {
  const normalisedFirst = normalisePhrase(first.replace(/https?:\/\/\S+/gi, ' '));
  const normalisedSecond = normalisePhrase(second.replace(/https?:\/\/\S+/gi, ' '));
  if (!normalisedFirst || !normalisedSecond) return false;
  if (normalisedFirst === normalisedSecond) return true;

  const firstTokens = meaningfulTokens(first);
  const secondTokens = meaningfulTokens(second);
  if (Math.min(firstTokens.size, secondTokens.size) < 3) return false;

  const overlap = [...firstTokens].filter((token) => secondTokens.has(token)).length;
  const union = new Set([...firstTokens, ...secondTokens]).size;
  const containment = overlap / Math.min(firstTokens.size, secondTokens.size);
  const jaccard = union > 0 ? overlap / union : 0;
  return jaccard >= 0.72 || (containment >= 0.82 && jaccard >= 0.58);
}

export function buildWeeklyFallbackCopy(
  input: WeeklyPostCopyInput,
  context: WeeklyFallbackContext,
  index = 0,
): WeeklyFallbackCopy {
  const service = compactText(context.serviceName);
  const price = cleanPrice(context.servicePrice);
  const quietPeriods = compactText(context.quietPeriods);
  const currentOfferCandidate = isOnlyInternalPlanningValue(context.currentOffer) ? '' : compactText(context.currentOffer);
  const currentOffer = findWeeklyCopyIssues(currentOfferCandidate, { groundedAdvice: context.groundedAdvice }).length === 0
    ? currentOfferCandidate
    : '';
  const proofPointCandidate = firstLine(context.proofPoint);
  const proofPoint = findWeeklyCopyIssues(proofPointCandidate, { groundedAdvice: context.groundedAdvice }).length === 0
    ? proofPointCandidate
    : '';
  const groundedAdvice = firstLine(context.groundedAdvice);
  const requestedCta = limitWords(context.defaultCta || '', 5);
  const defaultCta = findWeeklyCopyIssues(requestedCta, { groundedAdvice: context.groundedAdvice }).length === 0
    ? requestedCta
    : '';
  const variant = Math.abs(index) % 5;

  switch (input.postType) {
    case 'availability_or_booking_post': {
      const availability = quietPeriods
        ? `Current availability: ${sentence(quietPeriods)}`
        : service
          ? `${sentence(`${service} appointments are open to book`)}`
          : 'Appointments are open to book.';
      const supportingLine = currentOffer
        ? sentence(currentOffer)
        : variant === 0
          ? 'Choose the time that works for you.'
          : variant === 1
            ? 'Message when you are ready to choose a time.'
            : variant === 2
              ? 'Save the time that suits your week.'
              : variant === 3
                ? 'Pick the opening that fits your plans.'
                : 'Send a message to check the latest availability.';
      return {
        header: quietPeriods ? 'Appointments available' : 'Appointments are open',
        description: quietPeriods ? "See this week's available times." : service ? `Book your next ${limitWords(service, 8)} appointment.` : 'Choose a time for your next set.',
        cta: defaultCta || 'Book a time',
        caption: [availability, supportingLine, bookingAction(context, defaultCta || 'Book a time')].filter(Boolean).join('\n\n'),
      };
    }
    case 'image_led_nail_work_post':
      return {
        header: service ? `${limitWords(service, 5)} details` : 'A set from the studio',
        description: 'Real nail work, created here.',
        cta: defaultCta || 'Save this set',
        caption: [
          variant === 0
            ? 'One of the sets created in the studio.'
            : variant === 1
              ? 'A closer look at the nail work created here.'
              : variant === 2
                ? 'Real work from the nail desk, ready for your inspiration folder.'
                : variant === 3
                  ? 'Another set from the studio, shown in the details.'
                  : 'Nail work from the studio to save for later.',
          service ? `Service: ${sentence(service)}` : 'Save this as inspiration for a future appointment.',
          bookingAction(context, defaultCta || 'Save this set'),
        ].join('\n\n'),
      };
    case 'service_price_or_policy_post': {
      const serviceLabel = service || 'Service details';
      const priceLine = price ? `Available from ${price}.` : 'Ask for the current service details.';
      const detailLine = [
        'Here are the details for this service.',
        'A clear look at one bookable option.',
        'Keep this service in mind for your next appointment.',
        'The starting details, kept simple.',
        'One service option to consider next.',
      ][variant];
      return {
        header: limitWords(serviceLabel, 6),
        description: priceLine,
        cta: defaultCta || 'See service details',
        caption: [sentence(serviceLabel), detailLine, priceLine, bookingAction(context, defaultCta || 'See service details')].join('\n\n'),
      };
    }
    case 'service_spotlight_post': {
      const serviceLabel = service || 'Your next nail service';
      return {
        header: limitWords(serviceLabel, 6),
        description: service ? 'A closer look at this bookable service.' : 'Choose the service that suits your next set.',
        cta: defaultCta || 'Ask about this',
        caption: [
          service ? sentence(`${service} is available to book`) : 'Choose the nail service that fits your next appointment.',
          currentOffer
            ? sentence(currentOffer)
            : [
                'Message if you would like help choosing the right option.',
                'Ask what is included before choosing your appointment.',
                'Save this service for when you plan your next set.',
                'A simple option to discuss before you book.',
                'Send a message if this service sounds right for you.',
              ][variant],
          bookingAction(context, defaultCta || 'Ask about this'),
        ].join('\n\n'),
      };
    }
    case 'testimonial_or_proof_post':
      if (!proofPoint) {
        return buildWeeklyFallbackCopy({ ...input, postType: 'image_led_nail_work_post' }, context, index);
      }
      return {
        header: 'Client result',
        description: limitWords(proofPoint, 15),
        cta: defaultCta || 'Book a similar set',
        caption: [
          [
            'One result clients can see:',
            'One result behind the service:',
            'A result worth sharing:',
            'A closer look at the result:',
            'One detail that supports the work:',
          ][variant],
          sentence(proofPoint),
          service ? `Service: ${sentence(service)}` : '',
          bookingAction(context, defaultCta || 'Book a similar set'),
        ]
          .filter(Boolean)
          .join('\n\n'),
      };
    case 'aftercare_or_educational_post':
      if (!groundedAdvice) {
        return buildWeeklyFallbackCopy({ ...input, postType: service ? 'service_spotlight_post' : 'soft_brand_statement_or_reminder' }, context, index);
      }
      return {
        header: 'A note before booking',
        description: 'Guidance for your next appointment.',
        cta: defaultCta || 'Save this note',
        caption: [
          [
            'A quick note for your next appointment:',
            'Before your next visit, keep this in mind:',
            'One appointment note to keep handy:',
            'A care note for your next visit:',
            'Keep this guidance nearby:',
          ][variant],
          sentence(groundedAdvice),
          bookingAction(context, defaultCta || 'Save this note'),
        ].join('\n\n'),
      };
    case 'seasonal_or_trend_post':
      return {
        header: 'Nail inspiration to save',
        description: 'A colour idea for your next appointment.',
        cta: defaultCta || 'Save this idea',
        caption: [
          variant === 0
            ? 'A nail idea to keep for your next appointment.'
            : variant === 1
              ? 'Save this set to your nail inspiration folder.'
              : variant === 2
                ? 'A closer look for anyone planning their next set.'
                : variant === 3
                  ? 'One more nail idea to keep for later.'
                  : 'Add this look to the ideas for your next set.',
          service ? `Ask whether this look suits ${sentence(service)}` : 'Bring the saved photo when you are ready to choose your next look.',
          bookingAction(context, defaultCta || 'Save this idea'),
        ].join('\n\n'),
      };
    default:
      return {
        header: context.brandName ? limitWords(context.brandName, 6) : 'Your next set',
        description: 'Real work and an easy way to enquire.',
        cta: defaultCta || 'Message to book',
        caption: [
          service
            ? [
                `Thinking about ${service}?`,
                `${service} could be your next appointment.`,
                `Keep ${service} in mind for your next set.`,
                `A simple reminder about ${service}.`,
                `Ready to ask about ${service}?`,
              ][variant]
            : [
                'Thinking about your next set?',
                'Save this for your next appointment.',
                'A small reminder when you are ready to book.',
                'Your next nail idea can start here.',
                'Message when your next set is on your mind.',
              ][variant],
          [
            'Message when you are ready to talk through the options.',
            'Ask a question before choosing your appointment.',
            'Keep this post for when you are ready to enquire.',
            'The booking route is ready when you are.',
            'Send a message when you want to plan the details.',
          ][variant],
          bookingAction(context, defaultCta || 'Message to book'),
        ].join('\n\n'),
      };
  }
}

export function resolveDistinctWeeklyCaptions(
  inputs: Array<{ candidate: string | null | undefined; fallback: string }>,
  options: WeeklyCopyQualityOptions = {},
): WeeklyCaptionResolution[] {
  const accepted: string[] = [];

  return inputs.map((input, index) => {
    const reasons = findWeeklyCopyIssues(input.candidate, options);
    const candidate = typeof input.candidate === 'string' ? input.candidate.trim() : '';
    if (candidate && accepted.some((caption) => areCaptionsNearDuplicate(candidate, caption))) {
      reasons.push('duplicate');
    }

    const shouldUseFallback = reasons.length > 0;
    const text = shouldUseFallback ? input.fallback.trim() : candidate;
    const fallbackIssues = findWeeklyCopyIssues(text, options);
    if (fallbackIssues.length > 0) {
      throw new Error(`Weekly caption ${index + 1} failed validation: ${fallbackIssues.join(', ')}`);
    }
    if (accepted.some((caption) => areCaptionsNearDuplicate(text, caption))) {
      throw new Error(`Weekly caption ${index + 1} still duplicates another post after fallback`);
    }

    accepted.push(text);
    return {
      text,
      usedFallback: shouldUseFallback,
      reasons: [...new Set(reasons)],
    };
  });
}

export function validateWeeklyPackCopy(
  posts: WeeklyPackCopy[],
  options: WeeklyCopyQualityOptions = {},
): WeeklyPackCopyProblem[] {
  const problems: WeeklyPackCopyProblem[] = [];
  posts.forEach((post, postIndex) => {
    const fields: Array<{ field: WeeklyPackCopyProblem['field']; value: string | undefined; required: boolean }> = [
      { field: 'header', value: post.header, required: true },
      { field: 'description', value: post.description, required: true },
      { field: 'cta', value: post.cta, required: false },
      { field: 'caption', value: post.caption, required: true },
    ];
    for (const item of fields) {
      if (!item.required && !compactText(item.value)) continue;
      const issues = findWeeklyCopyIssues(item.value, options);
      if (issues.length > 0) problems.push({ postIndex, field: item.field, issues });
    }
  });

  for (let index = 0; index < posts.length; index += 1) {
    for (let previous = 0; previous < index; previous += 1) {
      if (areCaptionsNearDuplicate(posts[index].caption, posts[previous].caption)) {
        problems.push({ postIndex: index, field: 'caption', issues: ['duplicate'] });
        break;
      }
    }
  }
  return problems;
}
