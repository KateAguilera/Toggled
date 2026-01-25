import type { PublicCampaignFieldConstraint } from '@/types/publicCampaign';

export type ValidationResult = {
  ok: boolean;
  issues: string[];
  lines: string[];
};

export function normalizeNewlines(input: string, newlineToken: string) {
  // JSON uses "\\n" but once parsed it becomes "\n". We treat both safely.
  const token = newlineToken === '\\n' ? '\n' : newlineToken;
  return input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(new RegExp(escapeRegExp(token), 'g'), '\n');
}

export function validateField(
  value: string,
  constraint: PublicCampaignFieldConstraint,
  newlineToken: string,
): ValidationResult {
  const issues: string[] = [];
  const normalized = normalizeNewlines(value, newlineToken).trim();
  const lines = normalized.length ? normalized.split('\n') : [''];

  if (constraint.requiresNewlines) {
    if (constraint.maxLines && constraint.maxLines > 1 && !normalized.includes('\n')) {
      issues.push('requiresNewlines=true but no newline found');
    }
  }

  if (typeof constraint.maxLines === 'number') {
    if (lines.length > constraint.maxLines) issues.push(`maxLines exceeded (${lines.length} > ${constraint.maxLines})`);
  }

  if (typeof constraint.maxCharsPerLine === 'number') {
    lines.forEach((l, idx) => {
      if (l.length > constraint.maxCharsPerLine!) {
        issues.push(`line ${idx + 1} too long (${l.length} > ${constraint.maxCharsPerLine})`);
      }
    });
  }

  if (typeof constraint.maxChars === 'number') {
    if (normalized.length > constraint.maxChars) issues.push(`maxChars exceeded (${normalized.length} > ${constraint.maxChars})`);
  }

  return { ok: issues.length === 0, issues, lines };
}

export function hardClampToConstraints(
  value: string,
  constraint: PublicCampaignFieldConstraint,
  newlineToken: string,
): string {
  let normalized = normalizeNewlines(value, newlineToken);

  // Clamp lines first
  let lines = normalized.split('\n');
  if (typeof constraint.maxLines === 'number') {
    lines = lines.slice(0, constraint.maxLines);
  }
  if (typeof constraint.maxCharsPerLine === 'number') {
    lines = lines.map((l) => l.slice(0, constraint.maxCharsPerLine));
  }
  normalized = lines.join('\n').trim();

  if (typeof constraint.maxChars === 'number' && normalized.length > constraint.maxChars) {
    normalized = normalized.slice(0, constraint.maxChars).trim();
  }
  return normalized;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}


