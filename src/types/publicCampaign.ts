export type PublicCampaignIndustry = string;
export type PublicCampaignFormat = 'post' | 'story';

export interface PublicCampaignTemplate {
  id: string;
  format: PublicCampaignFormat;
  size: string;
  file: string;
  /**
   * Optional JSON-driven layout file (preferred).
   * If present, the editor should render this template via the JSON renderer.
   */
  layoutFile?: string;
  fields: string[];
  notes?: string;
}

export type PublicCampaignFieldConstraint = {
  maxLines?: number;
  maxCharsPerLine?: number;
  maxChars?: number;
  requiresNewlines?: boolean;
};

export interface PublicCampaignDefinition {
  id: string;
  name: string;
  description?: string;
  useCases?: string[];
  bestFor?: string;
  industries: PublicCampaignIndustry[];
  version: number;
  formats: Record<PublicCampaignFormat, { size: string }>;
  brief: {
    campaignType: string;
    goal: string;
    audiences: Record<string, string>;
    tone: string[];
    ctaPreference: string[];
    postIntents: Record<string, string>;
    copyRules: string[];
  };
  generationRules: {
    default: {
      strategy: 'generate_within_constraints';
      fallbackIfOverLimit: 'rewrite_shorter';
      newlineToken: '\n';
    };
  };
  constraints: {
    byTemplate: Record<string, Record<string, PublicCampaignFieldConstraint>>;
  };
  templates: PublicCampaignTemplate[];
  assets: Record<string, { images: string[] }>;
  uiOptions: {
    shared: {
      primary: string[];
      cta_caps: string[];
      cta_small: string[];
    };
    [industry: string]: any;
  };
  captionExamples: Record<string, Record<string, string[]>>;
}


