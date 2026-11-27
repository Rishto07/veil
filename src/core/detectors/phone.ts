import type { DetectionOccurrence } from '../../contracts/index.js';
import { findPhoneNumbersInText } from 'libphonenumber-js';
import { occurrenceId } from './email.js';
import { DEFAULT_PHONE_COUNTRY } from '../normalization/index.js';

export const PHONE_RULE_ID = 'phone.libphonenumber';

/**
 * Phone detection using the independently maintained libphonenumber-js package.
 * It uses locally bundled numbering metadata and is not a Google cloud service.
 * Locally bundled metadata; no network access. Only numbers libphonenumber
 * considers valid are emitted, which suppresses false positives.
 */
export function detectPhone(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];
  let matches: ReturnType<typeof findPhoneNumbersInText>;
  try {
    matches = findPhoneNumbersInText(text, { defaultCountry: DEFAULT_PHONE_COUNTRY });
  } catch {
    return out;
  }
  for (const match of matches) {
    const phone = match.number;
    if (!phone.isValid()) {
      continue;
    }
    const value = text.slice(match.startsAt, match.endsAt);
    out.push({
      id: occurrenceId('phone', match.startsAt, match.endsAt),
      type: 'phone',
      start: match.startsAt,
      end: match.endsAt,
      value,
      normalized: phone.number, // E.164
      validationStatus: 'valid',
      confidence: 'high',
      ruleId: PHONE_RULE_ID,
    });
  }
  return out;
}
