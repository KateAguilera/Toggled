import assert from "node:assert/strict";
import { buildBrandCardFromVisualProfile, brandCardToBrandOverrides, parseBrandCard } from "./brandCard";
import { buildFallbackBrandProfile } from "./brandVisualProfile";

function testBuildsCanonicalBrandCard() {
  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-1",
    profile: {
      backgroundColor: "#f7f1ea",
      surfaceColor: "#fffdfc",
      textColor: "#2a2320",
      accentColor: "#d7b8a5",
      mutedTextColor: "#7a6d65",
      borderColor: "#e8dcd3",
      fontFamily: "Playfair Display",
      headingStyle: "serif-elegant",
      density: "airy",
      imageBrightness: 1.08,
      imageContrast: 1.12,
      visualWorldId: "soft_luxury",
      visualWorldTraits: ["soft", "editorial"],
    },
    brandName: "Gloss Studio",
    logoUrl: "https://example.com/logo.png",
    primaryColor: "#d7b8a5",
    secondaryColor: "#f5c88a",
    referenceCount: 3,
    confirmedAt: "2026-06-22T10:00:00.000Z",
    preferredLayoutStyle: "editorial-minimal",
    avoid: ["cheap-looking gradients"],
    now: "2026-06-22T10:00:00.000Z",
  });

  assert.equal(card.brandName, "Gloss Studio");
  assert.equal(card.palette.background, "#F7F1EA");
  assert.equal(card.typography.headingFontId, "font_playfair");
  assert.equal(card.preferredLayoutStyle, "editorial-minimal");
  assert.deepEqual(card.avoid, ["cheap-looking gradients"]);
  assert.equal(card.dna?.overallFeel, "premium");
  assert.equal(card.dna?.spacing, "airy");
  assert.equal(card.dna?.alignment, "left");
  assert.equal(card.dna?.imageStyle, "rounded_card");
  assert.equal(card.dna?.headlineCase, "title");
  assert.equal(card.timestamps.confirmedAt, "2026-06-22T10:00:00.000Z");
  assert.equal(parseBrandCard(card)?.brandName, "Gloss Studio");

  const overrides = brandCardToBrandOverrides(card);
  assert.equal(overrides.backgroundColor, "#F7F1EA");
  assert.equal(overrides.fontFamily, "Playfair Display");
  assert.equal(overrides.mutedTextColor, "#7A6D65");
  assert.equal(overrides.borderColor, "#E8DCD3");
  assert.equal(overrides.secondaryColor, "#F5C88A");
  assert.equal(overrides.visualWorldId, "soft_luxury");
  assert.equal(overrides.layoutMood, "premium");
}

function testPreservesVisualWorldFromMetadataAndCompoundMoodTags() {
  const baseCard = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-visual-world",
    profile: {
      backgroundColor: "#F7F1EA",
      surfaceColor: "#FFFDFC",
      textColor: "#2A2320",
      accentColor: "#D7B8A5",
      mutedTextColor: "#7A6D65",
      borderColor: "#E8DCD3",
      fontFamily: "DM Sans",
      visualWorldId: "bold_editorial",
      visualWorldTraits: ["soft_luxury"],
    },
    brandName: "Gloss Studio",
    primaryColor: "#D7B8A5",
    referenceCount: 2,
    now: "2026-06-22T10:00:00.000Z",
  });

  const metadataOverrides = brandCardToBrandOverrides(baseCard);
  assert.equal(metadataOverrides.visualWorldId, "bold_editorial");
  assert.equal(metadataOverrides.layoutMood, "bold");

  const compoundMoodOverrides = brandCardToBrandOverrides({
    ...baseCard,
    metadata: {},
    moodTags: ["soft_luxury"],
  });
  assert.equal(compoundMoodOverrides.visualWorldId, "soft_luxury");
  assert.equal(compoundMoodOverrides.layoutMood, "premium");
}

function testVisualWorldDoesNotForcePresetTypography() {
  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-bold-world-serif",
    profile: {
      backgroundColor: "#F0F0F0",
      surfaceColor: "#E0E0DD",
      textColor: "#030304",
      accentColor: "#030304",
      mutedTextColor: "#555555",
      borderColor: "#D8D8D6",
      fontFamily: "Cormorant Garamond",
      headingStyle: "bold-uppercase",
      headingScale: "oversized",
      headingWeight: "black",
      textCase: "uppercase",
      visualWorldId: "bold_editorial",
      visualWorldConfidence: 90,
      referenceInfluence: "high",
      source: "style_reference",
    },
    brandName: "Townhouse",
    primaryColor: "#030304",
    referenceCount: 3,
    now: "2026-06-22T10:00:00.000Z",
    phase1BrandCardTokens: {
      source: "brand_style_references",
      sourceReferenceUrls: ["https://example.com/ref-1.png"],
      palette: {
        background: "#F0F0F0",
        surface: "#E0E0DD",
        ink: "#030304",
        accent: "#030304",
        neutrals: ["#555555", "#D8D8D6", "#E0E0DD"],
        confidence: "high",
        reason: "test palette",
      },
      typography: {
        headingFontId: "font_cormorant",
        labelFontId: "font_dm_sans",
        bodyFontId: "font_dm_sans",
        headingConfidence: 90,
        labelConfidence: 85,
        bodyConfidence: 85,
        fallbackUsed: false,
      },
    },
  });

  assert.equal(card.typography.headingFontId, "font_cormorant");
  assert.equal(card.typography.headingCase, "sentence");
  assert.equal(card.typography.emphasis, "none");
  assert.equal(card.metadata.visualWorldId, "bold_editorial");
  assert.equal(card.metadata.visualTokens?.headingWeight, "medium");
  assert.equal(card.metadata.visualTokens?.headingScale, "large");
}

function testNoBrandPathBuildsCanonicalBrandCard() {
  const fallbackProfile = buildFallbackBrandProfile({
    primaryColor: "#8F335D",
    secondaryColor: "#F0D5E0",
    referenceCount: 0,
    layoutFamily: "bold-promo",
  });

  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-no-brand",
    profile: fallbackProfile,
    brandName: "New Nail Studio",
    primaryColor: "#8F335D",
    secondaryColor: "#F0D5E0",
    referenceCount: 0,
    confirmedAt: "2026-06-22T11:00:00.000Z",
    preferredLayoutStyle: "bold-promo",
    now: "2026-06-22T11:00:00.000Z",
  });

  const parsed = parseBrandCard(card);
  assert.ok(parsed);
  assert.equal(parsed.workspaceId, "workspace-no-brand");
  assert.equal(parsed.brandName, "New Nail Studio");
  assert.equal(parsed.palette.accent, "#8F335D");
  assert.equal(parsed.palette.neutrals[2], "#F0D5E0");
  assert.equal(parsed.preferredLayoutStyle, "bold-promo");
  assert.equal(parsed.metadata.source, "brand_defaults");
  assert.equal(parsed.timestamps.confirmedAt, "2026-06-22T11:00:00.000Z");

  const overrides = brandCardToBrandOverrides(parsed);
  assert.equal(overrides.primaryColor, "#8F335D");
  assert.equal(overrides.secondaryColor, "#F0D5E0");
  assert.equal(overrides.visualWorldId, "soft_luxury");
  assert.equal(overrides.layoutMood, "premium");

  const boldStarter = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-no-brand-bold",
    profile: buildFallbackBrandProfile({
      primaryColor: "#6E7F91",
      secondaryColor: "#DCE7EC",
      referenceCount: 0,
      layoutFamily: "cool-girl",
    }),
    brandName: "Chrome Studio",
    primaryColor: "#6E7F91",
    secondaryColor: "#DCE7EC",
    referenceCount: 0,
    confirmedAt: "2026-06-22T11:00:00.000Z",
    preferredLayoutStyle: "cool-girl",
    now: "2026-06-22T11:00:00.000Z",
  });
  const boldParsed = parseBrandCard(boldStarter);
  assert.ok(boldParsed);
  assert.equal(brandCardToBrandOverrides(boldParsed).visualWorldId, "bold_editorial");
}

function testParsesLegacyMetadataShape() {
  const parsed = parseBrandCard({
    schemaVersion: 1,
    workspaceId: "workspace-legacy",
    palette: {
      background: "#F7F1EA",
      surface: "#FFFDFC",
      ink: "#2A2320",
      accent: "#D7B8A5",
      neutrals: ["#7A6D65", "#E8DCD3", "#F5C88A"],
    },
    typography: {
      headingCategory: "geometric-sans",
      headingFontId: "font_inter",
      labelCategory: "tracked-caps",
      labelFontId: "font_inter",
      headingCase: "title",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
    logoUrl: null,
    moodTags: ["clean", "minimal"],
    metadata: {
      brandName: "Legacy Nails",
      preferredLayoutStyle: "studio-minimal",
      avoid: ["messy crops"],
      generatedAt: "2026-06-20T09:00:00.000Z",
      confirmedAt: null,
    },
  });

  assert.ok(parsed);
  assert.equal(parsed.brandName, "Legacy Nails");
  assert.equal(parsed.preferredLayoutStyle, "studio-minimal");
  assert.deepEqual(parsed.avoid, ["messy crops"]);
  assert.equal(parsed.dna?.overallFeel, "premium");
  assert.equal(parsed.dna?.spacing, "balanced");
  assert.equal(parsed.dna?.alignment, "left");
  assert.equal(parsed.dna?.imageStyle, "rounded_card");
  assert.equal(parsed.dna?.headlineCase, "title");
  assert.deepEqual(parsed.dna?.avoid, ["messy crops"]);
  assert.equal(parsed.timestamps.createdAt, "2026-06-20T09:00:00.000Z");
}

function testExplicitDnaWinsBrandOverrides() {
  const parsed = parseBrandCard({
    schemaVersion: 1,
    workspaceId: "workspace-dna",
    brandName: "DNA Studio",
    palette: {
      background: "#F7F1EA",
      surface: "#FFFDFC",
      ink: "#2A2320",
      accent: "#D7B8A5",
      neutrals: ["#7A6D65", "#E8DCD3", "#F5C88A"],
    },
    typography: {
      headingCategory: "geometric-sans",
      headingFontId: "font_inter",
      labelCategory: "tracked-caps",
      labelFontId: "font_inter",
      headingCase: "title",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
    logoUrl: null,
    moodTags: ["clean"],
    avoid: ["busy collages"],
    metadata: {
      visualTokens: {
        textPlacement: "bottom-left",
        imageFrameStyle: "thin-border",
        ctaStyle: "label",
        logoTreatment: "subtle",
      },
    },
    dna: {
      overallFeel: "bold",
      spacing: "dense",
      alignment: "centre",
      imageStyle: "full_bleed",
      headlineCase: "upper",
      ctaStyle: "bold",
      logoStyle: "prominent",
      corners: "square",
      avoid: ["busy collages"],
    },
  });

  assert.ok(parsed);
  assert.equal(parsed.dna?.overallFeel, "bold");
  assert.equal(parsed.dna?.spacing, "dense");
  assert.equal(parsed.dna?.headlineCase, "upper");

  const overrides = brandCardToBrandOverrides(parsed);
  assert.equal(overrides.density, "compact");
  assert.equal(overrides.textAlign, "center");
  assert.equal(overrides.textPlacement, "center");
  assert.equal(overrides.imageFrameStyle, "full-bleed");
  assert.equal(overrides.imageCropStyle, "full-bleed");
  assert.equal(overrides.textCase, "uppercase");
  assert.equal(overrides.ctaStyle, "button");
  assert.equal(overrides.logoTreatment, "visible");
  assert.equal(overrides.radiusCard, "16px");
  assert.equal(overrides.ctaRadiusClass, "rounded-none");

  const titleCaseCard = parseBrandCard({
    ...parsed,
    dna: { ...parsed.dna, headlineCase: "title" },
  });
  assert.ok(titleCaseCard);
  assert.equal(brandCardToBrandOverrides(titleCaseCard).textCase, undefined);
}

function testSparseNeutralPaletteUsesConcreteFallbacks() {
  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-sparse-neutrals",
    profile: {
      backgroundColor: "#F7F1EA",
      surfaceColor: "#FFFDFC",
      textColor: "#2A2320",
      accentColor: "#D7B8A5",
      fontFamily: "DM Sans",
    },
    brandName: "Sparse Studio",
    primaryColor: "#D7B8A5",
    referenceCount: 1,
    now: "2026-06-22T10:00:00.000Z",
  });
  const parsed = parseBrandCard({
    ...card,
    palette: {
      ...card.palette,
      neutrals: ["#7A6D65"],
    },
  });

  assert.ok(parsed);
  const overrides = brandCardToBrandOverrides(parsed);
  assert.equal(overrides.mutedTextColor, "#7A6D65");
  assert.equal(overrides.borderColor, "#FFFDFC");
  assert.equal(overrides.secondaryColor, "#FFFDFC");
}

function testReferenceLedBrandCardPreservesDetailedRendererTokens() {
  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-reference-led",
    profile: {
      baseThemeId: "editorial-luxury",
      backgroundColor: "#090806",
      surfaceColor: "#F4EFE8",
      textColor: "#F8F2EA",
      mutedTextColor: "#C8B7A0",
      accentColor: "#C8A765",
      secondaryAccentColor: "#E7D2A1",
      borderColor: "#3A3228",
      fontFamily: "Playfair Display",
      headingStyle: "serif-elegant",
      headingScale: "oversized",
      headingWeight: "light",
      letterSpacing: "tight",
      layoutMood: "editorial",
      textPlacement: "caption-strip",
      density: "airy",
      imageCropStyle: "detail",
      imageFrameStyle: "full-bleed",
      imageBrightness: 1.02,
      imageContrast: 1.12,
      imageSaturation: 0.95,
      overlayStrength: "soft",
      photoDominance: "high",
      logoTreatment: "subtle",
      borderWeight: "hairline",
      brandMarkPosition: "top-right",
      ctaStyle: "label",
      visualWorldId: "editorial_luxury",
      visualWorldConfidence: 94,
      visualWorldTraits: ["magazine-style type blocks", "full-bleed manicure photography"],
      selectedReferenceDirection: "Combined references",
      referenceInfluence: "high",
      source: "style_reference",
      bodyTextTreatment: "small refined supporting copy",
      contrastLevel: "high",
      motifCompositionRules: ["thin metallic dividers", "editorial label rows"],
      brandArtDirection: {
        compositionRules: ["full-bleed manicure hero photography", "magazine-style image and type blocks"],
        motifs: ["thin metallic rules"],
      },
    },
    brandName: "Townhouse",
    primaryColor: "#FF6900",
    secondaryColor: "#FFFFFF",
    referenceCount: 3,
    styleReferenceUrls: ["ref-1.png", "ref-2.png", "ref-3.png"],
    now: "2026-06-23T10:00:00.000Z",
    preferredLayoutStyle: "bold-promo",
  });

  assert.equal(card.preferredLayoutStyle, "editorial-luxury");
  assert.equal(card.palette.accent, "#C8A765");
  assert.notEqual(card.palette.accent, "#FF6900");
  assert.equal(card.metadata.tokenPrecedence[1], "approved reference-derived token");
  assert.deepEqual((card.metadata.sourceInputs as { styleReferenceUrls: string[] }).styleReferenceUrls, ["ref-1.png", "ref-2.png", "ref-3.png"]);

  const overrides = brandCardToBrandOverrides(card);
  assert.equal(overrides.backgroundColor, "#090806");
  assert.equal(overrides.surfaceColor, "#F4EFE8");
  assert.equal(overrides.textColor, "#F8F2EA");
  assert.equal(overrides.accentColor, "#C8A765");
  assert.equal(overrides.secondaryAccentColor, "#E7D2A1");
  assert.equal(overrides.visualWorldId, "editorial_luxury");
  assert.equal(overrides.layoutFamily, "editorial-luxury");
  assert.equal(overrides.headingScale, "large");
  assert.equal(overrides.headingWeight, "light");
  assert.equal(overrides.letterSpacing, "tight");
  assert.equal(overrides.bodyTextTreatment, "small refined supporting copy");
  assert.equal(overrides.textPlacement, "caption-strip");
  assert.equal(overrides.density, "airy");
  assert.equal(overrides.imageCropStyle, "full-bleed");
  assert.equal(overrides.imageFrameStyle, "full-bleed");
  assert.equal(overrides.contrastLevel, "high");
  assert.deepEqual(overrides.motifCompositionRules, ["full-bleed manicure hero photography", "magazine-style image and type blocks"]);
}

function testPhase1TokensOverridePaletteAndFonts() {
  const card = buildBrandCardFromVisualProfile({
    workspaceId: "workspace-phase-1",
    profile: {
      source: "style_reference",
      fontFamily: "Bebas Neue",
      backgroundColor: "#FF0000",
      surfaceColor: "#00FF00",
      textColor: "#0000FF",
      accentColor: "#FF00FF",
      visualWorldConfidence: 80,
    },
    brandName: "Townhouse",
    primaryColor: "#FF00FF",
    referenceCount: 3,
    styleReferenceUrls: ["ref-1.jpg", "ref-2.jpg", "ref-3.jpg"],
    phase1BrandCardTokens: {
      source: "brand_style_references",
      palette: {
        background: "#F0F0F0",
        surface: "#0F1011",
        ink: "#040404",
        accent: "#040404",
        neutrals: ["#9A9A9A", "#D0D0D0", "#F7F7F7"],
      },
      typography: {
        headingFontId: "font_playfair",
        labelFontId: "font_montserrat",
        bodyFontId: "font_dm_sans",
      },
    },
  });

  assert.deepEqual(card.palette, {
    background: "#F0F0F0",
    surface: "#0F1011",
    ink: "#040404",
    accent: "#040404",
    neutrals: ["#9A9A9A", "#D0D0D0", "#F7F7F7"],
  });
  assert.equal(card.typography.headingFontId, "font_playfair");
  assert.equal(card.typography.labelFontId, "font_montserrat");
  assert.equal((card.metadata.visualTokens as Record<string, unknown>).backgroundColor, "#F0F0F0");
  assert.equal((card.metadata.visualTokens as Record<string, unknown>).primaryAccentColor, "#040404");
  assert.equal((card.metadata.visualTokens as Record<string, unknown>).headingFontId, "font_playfair");
}

function testRejectsInvalidCards() {
  const invalidPalette = parseBrandCard({
    palette: { background: "pink", surface: "#FFFDFC", ink: "#2A2320", accent: "#D7B8A5" },
    typography: {
      headingCategory: "geometric-sans",
      headingFontId: "font_inter",
      labelCategory: "tracked-caps",
      labelFontId: "font_inter",
      headingCase: "title",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
  });

  assert.equal(invalidPalette, null);

  const invalidTypography = parseBrandCard({
    palette: { background: "#F7F1EA", surface: "#FFFDFC", ink: "#2A2320", accent: "#D7B8A5" },
    typography: {
      headingCategory: "made-up",
      headingFontId: "font_inter",
      labelCategory: "tracked-caps",
      labelFontId: "font_inter",
      headingCase: "title",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
  });

  assert.equal(invalidTypography, null);

  const invalidFont = parseBrandCard({
    palette: { background: "#F7F1EA", surface: "#FFFDFC", ink: "#2A2320", accent: "#D7B8A5" },
    typography: {
      headingCategory: "geometric-sans",
      headingFontId: "font_unknown",
      labelCategory: "tracked-caps",
      labelFontId: "font_inter",
      headingCase: "title",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
  });

  assert.equal(invalidFont, null);
}

testBuildsCanonicalBrandCard();
testPreservesVisualWorldFromMetadataAndCompoundMoodTags();
testVisualWorldDoesNotForcePresetTypography();
testNoBrandPathBuildsCanonicalBrandCard();
testParsesLegacyMetadataShape();
testExplicitDnaWinsBrandOverrides();
testSparseNeutralPaletteUsesConcreteFallbacks();
testReferenceLedBrandCardPreservesDetailedRendererTokens();
testPhase1TokensOverridePaletteAndFonts();
testRejectsInvalidCards();

console.log("brandCard tests passed");
