import type { DetectionOccurrence } from '../../contracts/index.js';
import { occurrenceId } from './email.js';
import { luhnValid } from '../validators/luhn.js';
import { normalizeCard } from '../normalization/index.js';

export const CREDIT_CARD_RULE_ID = 'credit_card.luhn';

const MIN_CARD_DIGITS = 13;
const MAX_CARD_DIGITS = 19;

// One optional single space/dash between digits; not embedded in a longer digit run.
const CARD_CANDIDATE = /(?<![0-9])[0-9](?:[ -]?[0-9]){12,18}(?![0-9])/g;

export function detectCreditCard(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];
  // Consume scanning left-to-right; after a match, continue after it.
  let cursor = 0;
  const re = new RegExp(CARD_CANDIDATE.source, 'g');
  re.lastIndex = 0;
  for (const match of text.matchAll(CARD_CANDIDATE)) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    if (start < cursor) {
      continue;
    }
    const digits = normalizeCard(value);
    if (digits.length < MIN_CARD_DIGITS || digits.length > MAX_CARD_DIGITS) {
      continue;
    }
    // Luhn alone accepts degenerate repeated digits such as all zeroes. Those
    // are not useful payment-card candidates and create severe false positives.
    if (/^(.)\1+$/.test(digits)) {
      continue;
    }
    // Separators: only single space/dash between digits; no mixed runs like ' -'.
    if (/[ -]{2,}/.test(value) || /\s/.test(value.replace(/ /g, ''))) {
      continue;
    }
    if (!luhnValid(digits)) {
      continue; // Luhn rejects random numeric strings
    }
    out.push({
      id: occurrenceId('credit_card', start, end),
      type: 'credit_card',
      start,
      end,
      value,
      normalized: digits,
      validationStatus: 'valid',
      confidence: 'high',
      ruleId: CREDIT_CARD_RULE_ID,
    });
    cursor = end;
  }
  return out;
}
