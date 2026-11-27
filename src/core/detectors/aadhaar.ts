import type { DetectionOccurrence, ValidationStatus } from '../../contracts/index.js';
import { occurrenceId } from './email.js';
import { normalizeAadhaar } from '../normalization/index.js';
import { verhoeffValid } from '../validators/verhoeff.js';

export const AADHAAR_FORMAT_RULE_ID = 'aadhaar.format';
export const AADHAAR_VERHOEFF_RULE_ID = 'aadhaar.verhoeff';

// 12 digits, first digit 2-9, optionally grouped 4-4-4 with a single space/dash.
// Not embedded in a longer digit run.
const AADHAAR_REGEX = /(?<![0-9+])(?:[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?[0-9]{4})(?![0-9]|[ -][0-9])/g;

export function detectAadhaar(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];
  for (const match of text.matchAll(AADHAAR_REGEX)) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    const digits = normalizeAadhaar(value);
    if (digits.length !== 12) {
      continue;
    }
    // Reject mixed/inconsistent separators; allow contiguous 12-digit form.
    const sepMatch = /^[2-9][0-9]{3}(?:[ -]?[0-9]{4}[ -]?[0-9]{4})$/.test(value);
    if (!sepMatch) {
      continue;
    }
    const seps = value.match(/[ -]/g) ?? [];
    if (seps.length > 0 && !seps.every((s) => s === seps[0])) {
      continue;
    }
    const verhoeff = verhoeffValid(digits);
    const validationStatus: ValidationStatus = verhoeff ? 'valid' : 'unverified';
    out.push({
      id: occurrenceId('aadhaar', start, end),
      type: 'aadhaar',
      start,
      end,
      value,
      normalized: digits,
      validationStatus,
      confidence: verhoeff ? 'high' : 'medium',
      ruleId: verhoeff ? AADHAAR_VERHOEFF_RULE_ID : AADHAAR_FORMAT_RULE_ID,
    });
  }
  return out;
}
