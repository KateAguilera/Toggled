import assert from 'node:assert/strict';
import { brandCardToBrandOverrides, resolveBrandOverridesForWorkspace, resolveRenderBrandIdentityForWorkspace } from './brand-card.ts';

const validBrandCard = {
  schemaVersion: 1,
  workspaceId: 'workspace-1',
  brandName: 'Gloss Studio',
  palette: {
    background: '#F7F1EA',
    surface: '#FFFDFC',
    ink: '#2A2320',
    accent: '#D7B8A5',
    neutrals: ['#7A6D65', '#E8DCD3', '#F5C88A'],
  },
  typography: {
    headingCategory: 'high-contrast-serif',
    headingFontId: 'font_playfair',
    labelCategory: 'tracked-caps',
    labelFontId: 'font_inter',
    headingCase: 'title',
    emphasis: 'none',
  },
  shape: { corners: 'soft', density: 'balanced' },
  photo: { temperature: 'warm', brightness: 'natural', contrast: 'medium' },
  logoUrl: null,
  preferredLayoutStyle: 'editorial-minimal',
  avoid: ['messy crops'],
  timestamps: {
    createdAt: '2026-06-22T10:00:00.000Z',
    updatedAt: '2026-06-22T10:00:00.000Z',
    confirmedAt: null,
  },
  moodTags: ['luxe', 'soft'],
  metadata: {},
};

function fakeSupabase(params: {
  brandSource: 'legacy' | 'brand_card';
  brandAssets: Record<string, unknown> | null;
  brandSettings?: Record<string, unknown> | null;
}) {
  return {
    from(table: string) {
      return {
        select(_columns: string) {
          return {
            eq(_column: string, _value: string) {
              return {
                async maybeSingle() {
                  if (table === 'runtime_config') {
                    return { data: { value: params.brandSource }, error: null };
                  }
                  if (table === 'brand_assets') {
                    return { data: params.brandAssets, error: null };
                  }
                  if (table === 'brand_settings') {
                    return {
                      data: params.brandSettings ?? {
                        primary_colour: '#FF0000',
                        secondary_colour: '#00FF00',
                        font_family: 'Bebas Neue',
                      },
                      error: null,
                    };
                  }
                  return { data: null, error: { message: `Unexpected table ${table}` } };
                },
              };
            },
          };
        },
      };
    },
  };
}

const validIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'brand_card',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: validBrandCard,
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(validIdentity.brandSource, 'brand_card');
assert.equal(validIdentity.brandCard?.brandName, 'Gloss Studio');
assert.equal(validIdentity.brandCard?.dna?.overallFeel, 'premium');
assert.equal(validIdentity.brandCard?.dna?.spacing, 'balanced');
assert.equal(validIdentity.brandCard?.dna?.alignment, 'left');
assert.equal(validIdentity.brandCard?.dna?.imageStyle, 'rounded_card');
assert.equal(validIdentity.brandCard?.dna?.headlineCase, 'title');
assert.deepEqual(validIdentity.brandCard?.dna?.avoid, ['messy crops']);
assert.equal(validIdentity.brandOverrides.accentColor, '#D7B8A5');
assert.deepEqual(validIdentity.fallbackReasons, []);

const explicitDna = {
  overallFeel: 'bold',
  spacing: 'dense',
  alignment: 'centre',
  imageStyle: 'full_bleed',
  headlineCase: 'upper',
  ctaStyle: 'bold',
  logoStyle: 'prominent',
  corners: 'square',
  avoid: ['busy collages'],
} as const;

const dnaIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'brand_card',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: { ...validBrandCard, dna: explicitDna },
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(dnaIdentity.brandCard?.dna?.headlineCase, 'upper');
assert.equal(dnaIdentity.brandCard?.dna?.spacing, 'dense');
assert.deepEqual(dnaIdentity.brandCard?.dna?.avoid, ['busy collages']);

const dnaOverrides = brandCardToBrandOverrides(dnaIdentity.brandCard!);
assert.equal(dnaOverrides.density, 'compact');
assert.equal(dnaOverrides.textAlign, 'center');
assert.equal(dnaOverrides.textPlacement, 'center');
assert.equal(dnaOverrides.imageFrameStyle, 'full-bleed');
assert.equal(dnaOverrides.imageCropStyle, 'full-bleed');
assert.equal(dnaOverrides.textCase, 'uppercase');
assert.equal(dnaOverrides.ctaStyle, 'button');
assert.equal(dnaOverrides.logoTreatment, 'visible');
assert.equal(dnaOverrides.radiusCard, '16px');
assert.equal(dnaOverrides.ctaRadiusClass, 'rounded-none');

const confirmedCardOverrides = brandCardToBrandOverrides(
  { ...validBrandCard, logoUrl: 'https://example.com/logo.png' },
  { harmonizeImagesEnabled: true },
);
assert.equal(confirmedCardOverrides.accentColor, '#D7B8A5');
assert.equal(confirmedCardOverrides.mutedTextColor, '#7A6D65');
assert.equal(confirmedCardOverrides.borderColor, '#E8DCD3');
assert.equal(confirmedCardOverrides.secondaryColor, '#F5C88A');
assert.equal(confirmedCardOverrides.fontFamily, 'Playfair Display');
assert.equal(confirmedCardOverrides.logoTreatment, 'subtle');
assert.equal(confirmedCardOverrides.photoDominance, 'high');
assert.equal(confirmedCardOverrides.harmonizeImagesEnabled, true);
assert.equal(confirmedCardOverrides.visualWorldId, 'soft_luxury');
assert.equal(confirmedCardOverrides.layoutMood, 'premium');
assert.equal(confirmedCardOverrides.imageFrameStyle, 'soft-card');
assert.equal(confirmedCardOverrides.imageCropStyle, 'natural');
assert.equal(confirmedCardOverrides.textPlacement, 'bottom-left');
assert.equal(confirmedCardOverrides.ctaStyle, 'pill');

const metadataWorldOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  moodTags: ['minimal'],
  metadata: { visualWorldId: 'bold_editorial', visualWorldNotes: 'Flash-led editorial sets' },
});
assert.equal(metadataWorldOverrides.visualWorldId, 'bold_editorial');
assert.equal(metadataWorldOverrides.layoutMood, 'bold');
assert.equal(metadataWorldOverrides.visualWorldNotes, 'Flash-led editorial sets');

const compoundMoodOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  moodTags: ['soft_luxury'],
  metadata: {},
});
assert.equal(compoundMoodOverrides.visualWorldId, 'soft_luxury');
assert.equal(compoundMoodOverrides.layoutMood, 'premium');

const detailedReferenceOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  preferredLayoutStyle: 'editorial-luxury',
  palette: {
    background: '#090806',
    surface: '#F4EFE8',
    ink: '#F8F2EA',
    accent: '#C8A765',
    neutrals: ['#C8B7A0', '#3A3228', '#E7D2A1'],
  },
  metadata: {
    visualTokens: {
      visualWorldId: 'editorial_luxury',
      backgroundColor: '#090806',
      surfaceColor: '#F4EFE8',
      textColor: '#F8F2EA',
      primaryAccentColor: '#C8A765',
      secondaryAccentColor: '#E7D2A1',
      headingScale: 'oversized',
      headingWeight: 'light',
      letterSpacing: 'tight',
      layoutMood: 'editorial',
      textPlacement: 'caption-strip',
      density: 'airy',
      imageCropStyle: 'detail',
      imageFrameStyle: 'full-bleed',
      overlayStrength: 'soft',
      photoDominance: 'high',
      logoTreatment: 'subtle',
      borderWeight: 'hairline',
      brandMarkPosition: 'top-right',
      ctaStyle: 'label',
      bodyTextTreatment: 'small refined supporting copy',
      contrastLevel: 'high',
      motifCompositionRules: ['thin metallic dividers', 'editorial label rows'],
    },
  },
});
assert.equal(detailedReferenceOverrides.accentColor, '#C8A765');
assert.notEqual(detailedReferenceOverrides.accentColor, '#FF6900');
assert.equal(detailedReferenceOverrides.visualWorldId, 'editorial_luxury');
assert.equal(detailedReferenceOverrides.layoutFamily, 'editorial-luxury');
assert.equal(detailedReferenceOverrides.headingScale, 'oversized');
assert.equal(detailedReferenceOverrides.imageFrameStyle, 'full-bleed');
assert.equal(detailedReferenceOverrides.imageCropStyle, 'full-bleed');
assert.deepEqual(detailedReferenceOverrides.motifCompositionRules, ['thin metallic dividers', 'editorial label rows']);

const sharpAiryOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  shape: { corners: 'sharp', density: 'airy' },
  photo: { temperature: 'cool', brightness: 'moody', contrast: 'high' },
});
assert.equal(sharpAiryOverrides.imageFrameStyle, 'thin-border');
assert.equal(sharpAiryOverrides.imageCropStyle, 'framed');
assert.equal(sharpAiryOverrides.textPlacement, 'caption-strip');
assert.equal(sharpAiryOverrides.ctaStyle, 'pill');
assert.equal(sharpAiryOverrides.density, 'airy');

const pillOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  shape: { corners: 'pill', density: 'balanced' },
});
assert.equal(pillOverrides.imageFrameStyle, 'soft-card');
assert.equal(pillOverrides.ctaStyle, 'pill');

const sparseNeutralOverrides = brandCardToBrandOverrides({
  ...validBrandCard,
  palette: {
    ...validBrandCard.palette,
    neutrals: ['#7A6D65'],
  },
});
assert.equal(sparseNeutralOverrides.mutedTextColor, '#7A6D65');
assert.equal(sparseNeutralOverrides.borderColor, '#FFFDFC');
assert.equal(sparseNeutralOverrides.secondaryColor, '#FFFDFC');

const invalidIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'brand_card',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: {
        ...validBrandCard,
        palette: { ...validBrandCard.palette, background: 'cream' },
      },
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(invalidIdentity.brandSource, 'brand_card');
assert.equal(invalidIdentity.brandCard, null);
assert.deepEqual(invalidIdentity.brandOverrides, {});
assert.deepEqual(invalidIdentity.fallbackReasons, ['missing_or_invalid_brand_card_no_legacy_fallback']);

const unknownFontIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'brand_card',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: {
        ...validBrandCard,
        typography: { ...validBrandCard.typography, headingFontId: 'font_unknown' },
      },
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(unknownFontIdentity.brandCard, null);
assert.deepEqual(unknownFontIdentity.brandOverrides, {});
assert.deepEqual(unknownFontIdentity.fallbackReasons, ['missing_or_invalid_brand_card_no_legacy_fallback']);

const legacyIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'legacy',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: validBrandCard,
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(legacyIdentity.brandSource, 'brand_card');
assert.equal(legacyIdentity.brandOverrides.accentColor, '#D7B8A5');
assert.equal(legacyIdentity.brandCard?.brandName, 'Gloss Studio');

const legacyWithoutCardIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'legacy',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: null,
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(legacyWithoutCardIdentity.brandSource, 'legacy');
assert.equal(legacyWithoutCardIdentity.brandOverrides.accentColor, '#FF0000');
assert.equal(legacyWithoutCardIdentity.brandCard, null);

const legacyWithoutCardButWithInvalidCardIdentity = await resolveBrandOverridesForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'legacy',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: {
        ...validBrandCard,
        typography: { ...validBrandCard.typography, headingFontId: 'font_unknown' },
      },
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(legacyWithoutCardButWithInvalidCardIdentity.brandSource, 'legacy');
assert.equal(legacyWithoutCardButWithInvalidCardIdentity.brandOverrides.accentColor, '#FF0000');
assert.equal(legacyWithoutCardButWithInvalidCardIdentity.brandCard, null);

const confirmedRenderIdentity = await resolveRenderBrandIdentityForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'legacy',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: validBrandCard,
      brand_card_confirmed_at: '2026-06-22T10:00:00.000Z',
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(confirmedRenderIdentity.brandSource, 'brand_card');
assert.equal(confirmedRenderIdentity.brandOverrides.accentColor, '#D7B8A5');
assert.equal(confirmedRenderIdentity.brandCard?.brandName, 'Gloss Studio');
assert.deepEqual(confirmedRenderIdentity.fallbackReasons, []);

const unconfirmedRenderIdentity = await resolveRenderBrandIdentityForWorkspace({
  supabase: fakeSupabase({
    brandSource: 'legacy',
    brandAssets: {
      style_profile_cache: { accentColor: '#FF0000' },
      brand_card: validBrandCard,
      brand_card_confirmed_at: null,
    },
  }),
  workspaceId: 'workspace-1',
  legacyProfileToOverrides: () => ({ accentColor: '#FF0000' }),
});

assert.equal(unconfirmedRenderIdentity.brandSource, 'brand_card');
assert.equal(unconfirmedRenderIdentity.brandCard?.brandName, 'Gloss Studio');
assert.equal(unconfirmedRenderIdentity.brandOverrides.accentColor, '#D7B8A5');
assert.deepEqual(unconfirmedRenderIdentity.fallbackReasons, []);

console.log('edge brand-card resolver tests passed');
