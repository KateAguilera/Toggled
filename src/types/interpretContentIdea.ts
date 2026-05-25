export type InterpretLayoutFamily = 'editorial-minimal' | 'cool-girl' | 'bold-promo';
export type InterpretLayoutTemplate = 'float' | 'bottom-strip' | 'announcement' | 'duo';

export interface InterpretedContentIdea {
  headline: string;
  subheading: string;
  cta_text: string;
  layout_family: InterpretLayoutFamily;
  layout_template: InterpretLayoutTemplate;
  layout_type: string;
  creative_direction: string;
}
