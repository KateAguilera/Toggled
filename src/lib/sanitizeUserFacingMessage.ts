/** Strip "AI" branding from messages shown in toasts and UI (edge errors may still say AI). */
export function sanitizeUserFacingMessage(message: string): string {
  return message
    .replace(/\bAI HTML\b/gi, "preview")
    .replace(/\bAI[- ]?generated\b/gi, "generated")
    .replace(/\bAI generation\b/gi, "generation")
    .replace(/\bAI\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
