import assert from "node:assert/strict";
import { mergeToggledFieldsFromCreative, toggledCampaignSlotsToFields } from "@/lib/toggledFields";
import { toggledDataFieldTextMap } from "@/lib/toggledLayoutRegistry";
import { TOGGLED_TEMPLATE_FALLBACK_IMAGE } from "@/lib/toggledPreviewProps";
import { renderToggledDocument } from "./renderToggledDocument";

const baseInput = {
  layoutId: "photo" as const,
  themeId: "studio-minimal" as const,
  businessName: "Gloss Studio",
  bundledCss: "",
  fields: {
    title: "Fresh BIAB set",
    subtitle: "Soft pink with a clean glossy finish",
    cta: "Book similar",
  },
};

const validLayoutSpec = {
  version: 1,
  baseTemplate: "promo",
  canvas: {
    ratio: "4:5",
    padding: "airy",
    background: "brand_background",
    texture: "none",
    overlay: "none",
  },
  blocks: [
    {
      id: "image",
      type: "image",
      field: "image",
      area: { x: 2, y: 6, w: 10, h: 6 },
      fit: "contain",
      frame: "none",
      treatment: "floating",
      layer: 0,
    },
    {
      id: "copy",
      type: "text_stack",
      area: { x: 2, y: 2, w: 10, h: 4 },
      align: "center",
      rhythm: "editorial",
      items: ["eyebrow", "headline", "subtitle"],
      headlineScale: "lg",
      bodyScale: "sm",
      tone: "text",
      headlineEmphasis: { word: "BIAB", style: "italic" },
      divider: "none",
      ctaTreatment: "none",
      layer: 1,
    },
  ],
};

const layoutSpecRender = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    layoutSpec: validLayoutSpec,
    layoutLibraryEntryId: "layout-1",
    layoutLibraryRole: "promo_availability",
    layoutSpecSource: "brand_layout_library",
    layoutLibraryMatchType: "exact",
  },
});

assert.match(layoutSpecRender, /data-layout-spec-version="1"/);
assert.match(layoutSpecRender, /data-spec-text-stack="editorial"/);
assert.doesNotMatch(layoutSpecRender, /data-brand-mark="true"/);

const invalidLayoutSpecRender = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    layoutSpec: {
      ...validLayoutSpec,
      blocks: validLayoutSpec.blocks.filter((block) => block.type !== "image"),
    },
  },
});

assert.doesNotMatch(invalidLayoutSpecRender, /data-layout-spec-version="1"/);
assert.match(invalidLayoutSpecRender, /data-toggled-layout="photo"/);

const rendered = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    logoUrl: "https://example.com/logo.png",
    instagramHandle: "glossstudio",
    showLogo: true,
    showInstagramHandle: true,
  },
});

assert.match(rendered, new RegExp(TOGGLED_TEMPLATE_FALLBACK_IMAGE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(rendered, /data-field="logo"/);
assert.match(rendered, /src="https:\/\/example\.com\/logo\.png"/);
assert.doesNotMatch(rendered, /@glossstudio/);
assert.match(rendered, /data-brand-mark="true"[\s\S]*data-field="logo"[\s\S]*data-field="instagram"/);

const handleOnlyChrome = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    instagramHandle: "glossstudio",
    showLogo: true,
    showInstagramHandle: true,
  },
});

assert.doesNotMatch(handleOnlyChrome, /src="https:\/\/example\.com\/logo\.png"/);
assert.match(handleOnlyChrome, /@glossstudio/);
assert.match(handleOnlyChrome, /data-brand-mark="true"[\s\S]*data-field="logo"[\s\S]*data-field="instagram"/);

const nameOnlyChrome = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    showLogo: true,
    showInstagramHandle: true,
  },
});

assert.match(nameOnlyChrome, /Gloss Studio/);

const hiddenChrome = renderToggledDocument({
  ...baseInput,
  fields: {
    ...baseInput.fields,
    logoUrl: "https://example.com/logo.png",
    instagramHandle: "glossstudio",
    showLogo: false,
    showInstagramHandle: false,
  },
});

assert.doesNotMatch(hiddenChrome, /src="https:\/\/example\.com\/logo\.png"/);
assert.doesNotMatch(hiddenChrome, /@glossstudio/);
assert.match(hiddenChrome, /\[data-field="logo"\]\{display:none!important\}/);
assert.match(hiddenChrome, /\[data-field="instagram"\]\{display:none!important\}/);

const editorialLuxuryRender = renderToggledDocument({
  ...baseInput,
  layoutId: "photo",
  themeId: "editorial-luxury",
  brandOverrides: {
    backgroundColor: "#090806",
    surfaceColor: "#F4EFE8",
    textColor: "#F8F2EA",
    accentColor: "#C8A765",
    secondaryAccentColor: "#E7D2A1",
    fontFamily: "Playfair Display",
    visualWorldId: "editorial_luxury",
    headingScale: "oversized",
    headingWeight: "light",
    letterSpacing: "tight",
    textPlacement: "caption-strip",
    density: "airy",
    imageCropStyle: "detail",
    imageFrameStyle: "full-bleed",
    bodyTextTreatment: "small refined supporting copy",
    contrastLevel: "high",
    motifCompositionRules: ["thin metallic dividers", "editorial label rows"],
  },
});

assert.match(editorialLuxuryRender, /data-toggled-theme="editorial-luxury"/);
assert.match(editorialLuxuryRender, /Fresh BIAB set/);
assert.match(editorialLuxuryRender, /#C8A765/);
assert.doesNotMatch(editorialLuxuryRender, /#FF6900/i);

const sentenceSansLabelRender = renderToggledDocument({
  ...baseInput,
  layoutId: "hero",
  fields: {
    ...baseInput.fields,
    eyebrow: "Helpful guidance",
  },
  brandOverrides: {
    labelCategory: "sentence-sans",
  },
});

assert.match(sentenceSansLabelRender, /data-field="eyebrow"[^>]*normal-case tracking-normal[^>]*>\s*Helpful guidance\s*</);
assert.doesNotMatch(sentenceSansLabelRender, /data-field="eyebrow"[^>]*uppercase tracking-\[0\.2em\]/);

const brandDnaHeroInput = {
  ...baseInput,
  layoutId: "hero" as const,
  fields: {
    ...baseInput.fields,
    image: "https://example.com/hero.jpg",
    eyebrow: "New season",
  },
  brandOverrides: {
    imageFrameStyle: "full-bleed" as const,
    imageCropStyle: "full-bleed" as const,
    textCase: undefined,
  },
};
const brandDnaHeroRender = renderToggledDocument(brandDnaHeroInput);
const brandDnaHeroRenderAgain = renderToggledDocument(brandDnaHeroInput);

assert.equal(brandDnaHeroRender, brandDnaHeroRenderAgain);
assert.match(brandDnaHeroRender, /data-brand-image-frame="full-bleed"/);
assert.match(brandDnaHeroRender, /data-brand-image-crop="full-bleed"/);
assert.match(brandDnaHeroRender, /border-width:0/);

const brandDnaPromoInput = {
  ...baseInput,
  layoutId: "promo" as const,
  fields: {
    ...baseInput.fields,
    image: "https://example.com/promo.jpg",
    cta: "Book now",
  },
  brandOverrides: {
    ctaStyle: "button" as const,
    ctaRadiusClass: "rounded-none",
    imageFrameStyle: "none" as const,
    imageCropStyle: "framed" as const,
  },
};
const brandDnaPromoRender = renderToggledDocument(brandDnaPromoInput);

assert.equal(brandDnaPromoRender, renderToggledDocument(brandDnaPromoInput));
assert.match(brandDnaPromoRender, /data-brand-image-frame="none"/);
assert.match(brandDnaPromoRender, /data-brand-image-crop="framed"/);
assert.match(brandDnaPromoRender, /data-field="cta"[^>]*rounded-\[10px\]/);

const rowWithoutIntro = {
  header_text: "Before you book",
  description_text: "Helpful guidance that makes the appointment feel easy.",
  cta_text: "Read this",
  intro_text: "",
  content_text: "Supporting body copy.",
  label_text: "",
};

assert.equal(toggledDataFieldTextMap("type", rowWithoutIntro).eyebrow, "");
assert.equal(toggledDataFieldTextMap("grid", rowWithoutIntro).moodboardEyebrow, "");

const typeFieldsWithoutEyebrow = toggledCampaignSlotsToFields(
  "type",
  {
    eyebrow: "",
    headline: "Before you book",
    subheading: "Helpful guidance that makes the appointment feel easy.",
    body: "",
    caption: "",
    cta: "Read this",
    moodboardEyebrow: "",
    moodboardTitle: "",
  },
  { hero: "", imageA: "", imageB: "" },
  {},
);

assert.equal(typeFieldsWithoutEyebrow.eyebrow, "");
assert.equal(typeFieldsWithoutEyebrow.subtitle, "Helpful guidance that makes the appointment feel easy.");

const stalePersistedEyebrowFields = mergeToggledFieldsFromCreative({
  toggled_layout_id: "type",
  toggled_theme_id: "studio-minimal",
  header_text: "Before you book",
  description_text: "Helpful guidance that makes the appointment feel easy.",
  cta_text: "Read this",
  intro_text: "",
  content_text: "",
  label_text: "",
  toggled_fields: {
    title: "Before you book",
    eyebrow: "Helpful guidance that makes the appointment feel easy.",
    subtitle: "@glossstudio",
  },
});

assert.equal(stalePersistedEyebrowFields?.eyebrow, "");
assert.equal(stalePersistedEyebrowFields?.subtitle, "@glossstudio");

const splitWithoutEyebrowRender = renderToggledDocument({
  ...baseInput,
  layoutId: "split",
  fields: {
    ...baseInput.fields,
    title: "Proof from the desk",
    eyebrow: "",
    subtitle: "A recent result that shows the finish clients can expect.",
  },
});

assert.doesNotMatch(splitWithoutEyebrowRender, /data-field="eyebrow"/);
assert.doesNotMatch(splitWithoutEyebrowRender, /A recent result that shows the finish clients can expect\./);

const typeWithoutEyebrowRender = renderToggledDocument({
  ...baseInput,
  layoutId: "type",
  fields: {
    ...baseInput.fields,
    title: "Before you book",
    eyebrow: "",
    subtitle: "@glossstudio",
  },
});

assert.doesNotMatch(typeWithoutEyebrowRender, /data-field="eyebrow"/);
assert.doesNotMatch(typeWithoutEyebrowRender, /@glossstudio/);

console.log("renderToggledDocument tests passed");
