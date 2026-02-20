import { enhanceText } from '@/actions/aiGeneration';
import type { PublicCampaignFieldConstraint } from '@/types/publicCampaign';
import { hardClampToConstraints, validateField } from './validate';

export async function rewriteShorterToFit(params: {
  workspaceId: string;
  currentText: string;
  fieldLabel: string;
  briefContext: string;
  constraint: PublicCampaignFieldConstraint;
  newlineToken: string;
}): Promise<{ text: string; didRewrite: boolean; validationAfter: ReturnType<typeof validateField> }> {
  const { workspaceId, currentText, fieldLabel, briefContext, constraint, newlineToken } = params;

  const validationBefore = validateField(currentText, constraint, newlineToken);
  if (validationBefore.ok) {
    return { text: currentText, didRewrite: false, validationAfter: validationBefore };
  }

  const linesRule = constraint.maxLines ? `${constraint.maxLines} line(s)` : 'the required number of lines';
  const perLineRule = constraint.maxCharsPerLine ? `${constraint.maxCharsPerLine} chars per line` : 'line length limits';
  const totalRule = constraint.maxChars ? `${constraint.maxChars} total characters` : 'total character limits';
  const newlineRule = constraint.requiresNewlines ? `Use \"${newlineToken}\" for line breaks.` : `Do not add extra line breaks.`;

  const customPrompt = `
Rewrite the ${fieldLabel} to be shorter while preserving meaning and tone.
Constraints:
- Max lines: ${linesRule}
- Max per-line: ${perLineRule}
- Max total: ${totalRule}
- ${newlineRule}
${briefContext ? `Context: ${briefContext}` : ''}

Return ONLY the rewritten text.`.trim();

  const result = await enhanceText({
    workspaceId,
    currentText,
    fieldType: 'text',
    customPrompt,
  });

  const candidate = (result.text || '').trim();
  let after = validateField(candidate, constraint, newlineToken);
  if (after.ok) {
    return { text: candidate, didRewrite: true, validationAfter: after };
  }

  // Last resort: hard clamp so it always renders.
  const clamped = hardClampToConstraints(candidate || currentText, constraint, newlineToken);
  after = validateField(clamped, constraint, newlineToken);
  return { text: clamped, didRewrite: true, validationAfter: after };
}


