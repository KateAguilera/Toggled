/**
 * Copy Validation Utilities
 * 
 * Enforces template-specific copy rules (exactWords, maxWords, maxChars)
 * to ensure AI-generated text fits perfectly in SVG templates.
 */

export interface CopyRules {
  header_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
  description_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
  cta_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
}

export interface GeneratedCopy {
  header_text?: string;
  description_text?: string;
  cta_text?: string;
}

/**
 * Enforce all copy rules on generated text
 */
export async function enforceRules(
  generated: GeneratedCopy,
  rules: CopyRules,
  regenerateCallback?: (field: string, stricterPrompt: string) => Promise<string>
): Promise<GeneratedCopy> {
  const result = { ...generated };

  // Enforce header_text rules
  if (rules.header_text && result.header_text) {
    if (rules.header_text.exactWords) {
      result.header_text = await enforceExactWords(
        result.header_text,
        rules.header_text.exactWords,
        regenerateCallback ? () => regenerateCallback('header_text', `Generate EXACTLY ${rules.header_text!.exactWords} words. No more, no less.`) : undefined
      );
    }
    if (rules.header_text.maxWords) {
      result.header_text = enforceMaxWords(result.header_text, rules.header_text.maxWords);
    }
    if (rules.header_text.maxChars) {
      result.header_text = truncateChars(result.header_text, rules.header_text.maxChars);
    }
  }

  // Enforce description_text rules
  if (rules.description_text && result.description_text) {
    if (rules.description_text.exactWords) {
      result.description_text = await enforceExactWords(
        result.description_text,
        rules.description_text.exactWords,
        regenerateCallback ? () => regenerateCallback('description_text', `Generate EXACTLY ${rules.description_text!.exactWords} words. No more, no less.`) : undefined
      );
    }
    if (rules.description_text.maxWords) {
      result.description_text = enforceMaxWords(result.description_text, rules.description_text.maxWords);
    }
    if (rules.description_text.maxChars) {
      result.description_text = truncateChars(result.description_text, rules.description_text.maxChars);
    }
  }

  // Enforce cta_text rules
  if (rules.cta_text && result.cta_text) {
    if (rules.cta_text.exactWords) {
      result.cta_text = await enforceExactWords(
        result.cta_text,
        rules.cta_text.exactWords,
        regenerateCallback ? () => regenerateCallback('cta_text', `Generate EXACTLY ${rules.cta_text!.exactWords} words. No more, no less.`) : undefined
      );
    }
    if (rules.cta_text.maxWords) {
      result.cta_text = enforceMaxWords(result.cta_text, rules.cta_text.maxWords);
    }
    if (rules.cta_text.maxChars) {
      result.cta_text = truncateChars(result.cta_text, rules.cta_text.maxChars);
    }
  }

  return result;
}

/**
 * Enforce exact word count
 * If text has too few words and regenerateCallback is provided, retry once
 * If text has too many words, truncate
 * Don't pad with filler words
 */
async function enforceExactWords(
  text: string,
  wordCount: number,
  regenerateCallback?: () => Promise<string>
): Promise<string> {
  const words = text.trim().split(/\s+/);
  
  // Perfect match
  if (words.length === wordCount) {
    return text;
  }
  
  // Too many words - truncate
  if (words.length > wordCount) {
    return words.slice(0, wordCount).join(' ');
  }
  
  // Too few words - retry once if callback provided
  if (words.length < wordCount && regenerateCallback) {
    console.log(`[enforceExactWords] Text has ${words.length} words, need ${wordCount}. Retrying generation...`);
    try {
      const retryText = await regenerateCallback();
      const retryWords = retryText.trim().split(/\s+/);
      
      if (retryWords.length === wordCount) {
        return retryText;
      }
      if (retryWords.length > wordCount) {
        return retryWords.slice(0, wordCount).join(' ');
      }
    } catch (error) {
      console.error('[enforceExactWords] Retry failed:', error);
    }
  }
  
  // Last resort: use as-is (don't pad with filler)
  console.warn(`[enforceExactWords] Could not enforce exact word count. Using: "${text}"`);
  return text;
}

/**
 * Enforce maximum word count by truncating at word boundary
 */
function enforceMaxWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) {
    return text;
  }
  return words.slice(0, maxWords).join(' ');
}

/**
 * Truncate text to maximum character count
 */
function truncateChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }
  return text.slice(0, maxChars).trim();
}

