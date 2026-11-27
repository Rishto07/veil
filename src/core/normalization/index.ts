export { normalizeEmail } from './email.js';
export { normalizeIpv4, isValidIpv4 } from './ipv4.js';
export { normalizeIpv6, isValidIpv6, parseIpv6 } from './ipv6.js';
export { normalizePhone, isValidPhone, DEFAULT_PHONE_COUNTRY } from './phone.js';

/** Normalize Indian PAN to uppercase. */
export function normalizePan(value: string): string {
  return value.trim().toUpperCase();
}

/** Normalize Aadhaar to 12 contiguous digits (separators removed). */
export function normalizeAadhaar(value: string): string {
  return value.replace(/[^0-9]/g, '');
}

/** Normalize a card number to digits only. */
export function normalizeCard(value: string): string {
  return value.replace(/[^0-9]/g, '');
}
