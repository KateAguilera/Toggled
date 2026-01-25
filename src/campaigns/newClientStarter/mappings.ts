export type TemplateId =
  | 'post_1_offer'
  | 'post_2_includes'
  | 'post_3_proof'
  | 'post_4_lastcall'
  | 'story_1_offer';

export type FieldName = 'headline' | 'subheading' | 'cta' | 'text_1';

export type SvgTextTarget =
  | { kind: 'single'; svgId: string }
  | { kind: 'lines'; svgIds: string[] };

export const textMappings: Record<TemplateId, Partial<Record<FieldName, SvgTextTarget>>> = {
  post_1_offer: {
    headline: { kind: 'single', svgId: 'Header' },
    subheading: { kind: 'single', svgId: 'Subheader' },
    cta: { kind: 'single', svgId: 'CTA' },
  },
  post_2_includes: {
    headline: { kind: 'single', svgId: 'Heading' },
    subheading: { kind: 'single', svgId: 'Subheading' },
    text_1: { kind: 'lines', svgIds: ['text 1', 'Text 2', 'Text 3', 'Text 4'] },
  },
  post_3_proof: {
    headline: { kind: 'single', svgId: 'Header' },
    subheading: { kind: 'single', svgId: 'Subheader' },
    cta: { kind: 'single', svgId: 'CTA' },
  },
  post_4_lastcall: {
    headline: { kind: 'single', svgId: 'Heading' },
    subheading: { kind: 'single', svgId: 'Subheading' },
    cta: { kind: 'single', svgId: 'CTA' },
  },
  story_1_offer: {
    headline: { kind: 'single', svgId: 'new vibes' },
    subheading: { kind: 'single', svgId: 'Subheading' },
    cta: { kind: 'single', svgId: 'CTA' },
  },
};

export type ImageBox = { x: number; y: number; width: number; height: number };
export type ImageTarget =
  | { kind: 'single'; svgId: string; box: ImageBox }
  | { kind: 'pair'; left: { svgId: string; box: ImageBox }; right: { svgId: string; box: ImageBox } };

export const imageMappings: Record<TemplateId, ImageTarget | null> = {
  post_1_offer: {
    kind: 'single',
    svgId: 'Image',
    box: { x: 0, y: 0, width: 1080, height: 1350 },
  },
  post_2_includes: {
    kind: 'single',
    svgId: 'Image',
    box: { x: 390, y: 950, width: 300, height: 300 },
  },
  post_3_proof: {
    kind: 'pair',
    left: { svgId: 'Image 1', box: { x: 0, y: 0, width: 538, height: 1100 } }, // BEFORE
    right: { svgId: 'Image 2', box: { x: 540, y: 0, width: 538, height: 1100 } }, // AFTER
  },
  post_4_lastcall: {
    kind: 'single',
    svgId: 'Image',
    box: { x: 0, y: 0, width: 1080, height: 1350 },
  },
  story_1_offer: {
    kind: 'single',
    svgId: 'Image',
    box: { x: 0, y: 0, width: 1080, height: 1920 },
  },
};


