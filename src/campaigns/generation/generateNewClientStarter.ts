import type { PublicCampaignDefinition, PublicCampaignFormat } from '@/types/publicCampaign';
import { validateField } from '@/campaigns/constraints/validate';
import { rewriteShorterToFit } from '@/campaigns/constraints/rewriteShorter';
import { enhanceText } from '@/actions/aiGeneration';

export type GenerateInput = {
  workspaceId: string;
  campaign: PublicCampaignDefinition;
  industry: string;
  format: PublicCampaignFormat;
  templateId: string;
  primary: string;
  image?: string;
  image_1?: string;
  image_2?: string;
  selections: {
    headline?: string | null; // preset or null for AI
    subheading?: string | null;
    text_1?: string | null;
    cta?: string | null;
  };
};

export type GeneratedPayload = {
  templateId: string;
  industry: string;
  primary: string;
  image?: string;
  image_1?: string;
  image_2?: string;
  fields: Record<string, string>;
  validation: Record<string, { ok: boolean; issues: string[] }>;
};

export async function generateNewClientStarter(input: GenerateInput): Promise<GeneratedPayload> {
  const { workspaceId, campaign, industry, templateId, primary, image, image_1, image_2, selections } = input;

  const rules = campaign.generationRules.default;
  const newlineToken = rules.newlineToken;
  const constraints = campaign.constraints.byTemplate[templateId] || {};

  const audience = campaign.brief.audiences[industry] || '';
  const tone = (campaign.brief.tone || []).join(', ');
  const ctaPreference = (campaign.brief.ctaPreference || []).join(' | ');
  const intent = campaign.brief.postIntents?.[templateId] || '';

  const briefContext = [
    `Campaign: ${campaign.brief.campaignType}`,
    `Goal: ${campaign.brief.goal}`,
    audience ? `Audience: ${audience}` : '',
    tone ? `Tone: ${tone}` : '',
    intent ? `Template intent: ${intent}` : '',
    ctaPreference ? `CTA preference: ${ctaPreference}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const fields: Record<string, string> = {};
  const validation: Record<string, { ok: boolean; issues: string[] }> = {};

  const generateField = async (fieldName: string, current: string | null | undefined) => {
    const fieldConstraint = constraints[fieldName];
    const chosen = current ?? '';

    // If user picked a preset, use it (but still validate).
    if (chosen.trim()) {
      if (fieldConstraint) {
        const v = validateField(chosen, fieldConstraint, newlineToken);
        validation[fieldName] = { ok: v.ok, issues: v.issues };
      }
      fields[fieldName] = chosen;
      return;
    }

    // Otherwise AI-generate.
    const constraintLine = fieldConstraint
      ? `Constraints:\n- maxLines: ${fieldConstraint.maxLines ?? 'n/a'}\n- maxCharsPerLine: ${fieldConstraint.maxCharsPerLine ?? 'n/a'}\n- maxChars: ${fieldConstraint.maxChars ?? 'n/a'}\n- requiresNewlines: ${fieldConstraint.requiresNewlines ? 'true' : 'false'}\n- newlineToken: ${newlineToken}\n`
      : '';

    const customPrompt = `
Write ${fieldName} for template ${templateId}.
${briefContext}
${constraintLine}
Follow constraints strictly. Return ONLY the text for ${fieldName}.`.trim();

    const result = await enhanceText({
      workspaceId,
      currentText: '',
      fieldType: fieldName === 'headline' ? 'header' : 'text',
      customPrompt,
    });

    let text = (result.text || '').trim();
    if (fieldConstraint) {
      let v = validateField(text, fieldConstraint, newlineToken);
      if (!v.ok && rules.fallbackIfOverLimit === 'rewrite_shorter') {
        const rewritten = await rewriteShorterToFit({
          workspaceId,
          currentText: text,
          fieldLabel: fieldName,
          briefContext,
          constraint: fieldConstraint,
          newlineToken,
        });
        text = rewritten.text;
        v = rewritten.validationAfter;
      }
      validation[fieldName] = { ok: v.ok, issues: v.issues };
    }
    fields[fieldName] = text;
  };

  // Generate/choose only fields that exist in this template.
  const templateFields = campaign.templates.find((t) => t.id === templateId)?.fields || [];

  if (templateFields.includes('headline')) await generateField('headline', selections.headline);
  if (templateFields.includes('subheading')) await generateField('subheading', selections.subheading);
  if (templateFields.includes('text_1')) await generateField('text_1', selections.text_1);
  if (templateFields.includes('cta')) await generateField('cta', selections.cta);

  // Primary is not validated here; it's a color.
  return {
    templateId,
    industry,
    primary,
    image,
    image_1,
    image_2,
    fields,
    validation,
  };
}


