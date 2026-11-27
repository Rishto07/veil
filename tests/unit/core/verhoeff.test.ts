import { describe, it, expect } from 'vitest';
import { verhoeffValid } from '../../../src/core/validators/verhoeff.js';

describe('Verhoeff validation', () => {
  it('accepts checksum-valid numbers', () => {
    expect(verhoeffValid('234567890124')).toBe(true);
    expect(verhoeffValid('987654321096')).toBe(true);
    expect(verhoeffValid('567890123458')).toBe(true);
    expect(verhoeffValid('2363')).toBe(true); // classic Verhoeff example
  });

  it('rejects checksum-invalid numbers', () => {
    expect(verhoeffValid('234567890123')).toBe(false);
    expect(verhoeffValid('987654321096'.slice(0, 11) + '8')).toBe(false);
    expect(verhoeffValid('123456789012')).toBe(false);
  });

  it('rejects empty / non-digit', () => {
    expect(verhoeffValid('')).toBe(false);
    expect(verhoeffValid('abcd')).toBe(false);
  });
});
