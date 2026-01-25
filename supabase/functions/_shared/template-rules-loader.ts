/**
 * Template Rules Loader
 * 
 * Loads template-specific AI generation rules for both copy and images.
 * Hardcoded for now to avoid Deno JSON import issues.
 */

// Hardcoded template rules (TODO: Find better way to share with frontend)
const templateRulesData = {
  "airdrop_notification": {
    "copyRules": {
      "header_text": { "exactWords": 3 },
      "description_text": { "maxChars": 60 },
      "cta_text": { "maxWords": 2 }
    },
    "imageRules": {
      "style": "AirDrop-style reveal, clean, modern, premium",
      "subject": "beauty result relevant to the industry",
      "avoid": ["text", "logos", "watermarks"]
    }
  }
};

export interface CopyRules {
  header_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
  description_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
  cta_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
}

export interface ImageRules {
  style: string;
  subject: string;
  avoid: string[];
}

export interface TemplateRules {
  copyRules?: CopyRules;
  imageRules?: ImageRules;
}

/**
 * Get template rules by layout type
 */
export function getTemplateRules(layoutType: string): TemplateRules | null {
  const rules = (templateRulesData as Record<string, TemplateRules>)[layoutType];
  return rules || null;
}

/**
 * Check if template supports AI copy generation
 */
export function supportsCopyGeneration(layoutType: string): boolean {
  const rules = getTemplateRules(layoutType);
  return !!(rules && rules.copyRules);
}

/**
 * Check if template supports AI image generation
 */
export function supportsImageGeneration(layoutType: string): boolean {
  const rules = getTemplateRules(layoutType);
  return !!(rules && rules.imageRules);
}

