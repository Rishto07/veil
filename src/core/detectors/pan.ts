import type { DetectionOccurrence } from '../../contracts/index.js';
import { occurrenceId } from './email.js';
import { normalizePan } from '../normalization/index.js';

export const PAN_RULE_ID = 'pan.indian.format';

// Indian PAN: 5 letters + 4 digits + 1 letter. Holder-type letter (4th char)
// is one of P C H F A T B L J G. Format is what we detect; there is no checksum.
const PAN_REGEX = /\b[A-Za-z]{5}[0-9]{4}[A-Za-z]\b/g;

export function detectPan(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];

  // Quick DoS prevention: skip if text is extremely long with no letters
  if (text.length > 10000 && !/[A-Za-z]/.test(text)) {
    return out;
  }

  for (const match of text.matchAll(PAN_REGEX)) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    out.push({
      id: occurrenceId('pan', start, end),
      type: 'pan',
      start,
      end,
      value,
      normalized: normalizePan(value),
      validationStatus: 'valid', // format is the validation; PAN has no checksum
      confidence: 'high',
      ruleId: PAN_RULE_ID,
    });
  }
  return out;
}
