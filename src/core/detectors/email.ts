import type { DetectionOccurrence } from '../../contracts/index.js';
import { normalizeEmail } from '../normalization/index.js';

export const EMAIL_RULE_ID = 'email.rfc5322-basic';

// Pragmatic email pattern; avoids obvious false positives.
const EMAIL_REGEX =
  /[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}/g;

export function detectEmail(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];

  // Quick DoS prevention: skip if text is extremely long with no @ signs
  if (text.length > 10000 && !text.includes('@')) {
    return out;
  }

  for (const match of text.matchAll(EMAIL_REGEX)) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    // Boundary checks: don't match inside a longer token.
    const before = (start > 0 ? text[start - 1] : '') ?? '';
    const after = (end < text.length ? text[end] : '') ?? '';
    if (/[A-Za-z0-9._%+-]/.test(before) || /[A-Za-z0-9-]/.test(after)) {
      continue;
    }
    out.push({
      id: occurrenceId('email', start, end),
      type: 'email',
      start,
      end,
      value,
      normalized: normalizeEmail(value),
      validationStatus: 'valid',
      confidence: 'high',
      ruleId: EMAIL_RULE_ID,
    });
  }
  return out;
}

export function occurrenceId(type: string, start: number, end: number): string {
  return `occ_${type}_${start}_${end}`;
}
