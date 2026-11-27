import { describe, it, expect } from 'vitest';
import { luhnValid } from '../../../src/core/validators/luhn.js';

describe('Luhn validation', () => {
  it('accepts known public payment test card numbers', () => {
    // Public test numbers, not real cards.
    expect(luhnValid('4111111111111111')).toBe(true); // Visa test
    expect(luhnValid('4242424242424242')).toBe(true); // Stripe test
    expect(luhnValid('5555555555554444')).toBe(true); // Mastercard test
    expect(luhnValid('5105105105105100')).toBe(true);
    expect(luhnValid('378282246310005')).toBe(true); // Amex test
    expect(luhnValid('6011111111111117')).toBe(true); // Discover test
    expect(luhnValid('3566002020360505')).toBe(true); // JCB test
    expect(luhnValid('30569309025904')).toBe(true); // Diners test
    expect(luhnValid('4222222222222')).toBe(true); // Visa 13
  });

  it('rejects numbers that fail the checksum', () => {
    expect(luhnValid('4111111111111112')).toBe(false);
    expect(luhnValid('4111111111111110')).toBe(false);
    expect(luhnValid('1234567812345678')).toBe(false);
    expect(luhnValid('4242424242424241')).toBe(false);
  });

  it('rejects random numeric strings of card length (false-positive prevention)', () => {
    expect(luhnValid('1234567890123456')).toBe(false);
    expect(luhnValid('9999999999999999')).toBe(false);
    expect(luhnValid('1111111111111111')).toBe(false);
    expect(luhnValid('0000000000000000')).toBe(true); // all-zero passes Luhn but is filtered by type context
  });

  it('rejects non-digit / empty input', () => {
    expect(luhnValid('')).toBe(false);
    expect(luhnValid('4111-1111-1111-1111')).toBe(false); // separators must be stripped by caller
    expect(luhnValid('abcd')).toBe(false);
    expect(luhnValid('411111111111111a')).toBe(false);
  });
});
