import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

export const DEFAULT_PHONE_COUNTRY: CountryCode = 'IN';

/** Normalize a phone number to E.164 when possible; fall back to digit string. */
export function normalizePhone(value: string, country: CountryCode = DEFAULT_PHONE_COUNTRY): string {
  const parsed = parsePhoneNumberFromString(value, country);
  if (parsed) {
    return parsed.number; // E.164
  }
  // Fallback: keep leading '+' and digits.
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^0-9]/g, '');
  return hasPlus ? `+${digits}` : digits;
}

/** Whether libphonenumber considers the number valid. */
export function isValidPhone(value: string, country: CountryCode = DEFAULT_PHONE_COUNTRY): boolean {
  const parsed = parsePhoneNumberFromString(value, country);
  return parsed?.isValid() ?? false;
}
