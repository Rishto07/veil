import { describe, it, expect } from 'vitest';
import {
  normalizeEmail,
  normalizeIpv4,
  isValidIpv4,
  normalizeIpv6,
  isValidIpv6,
  normalizePhone,
  normalizePan,
  normalizeAadhaar,
  normalizeCard,
} from '../../../src/core/normalization/index.js';

describe('email normalization', () => {
  it('lowercases + trims', () => {
    expect(normalizeEmail('  Alice@Example.COM ')).toBe('alice@example.com');
    expect(normalizeEmail('ALICE@example.com')).toBe(normalizeEmail('alice@example.com'));
  });
  it('keeps +tag distinct', () => {
    expect(normalizeEmail('a+b@x.com')).not.toBe(normalizeEmail('a@x.com'));
  });
});

describe('IPv4', () => {
  it('validates octets', () => {
    expect(isValidIpv4('192.168.1.1')).toBe(true);
    expect(isValidIpv4('0.0.0.0')).toBe(true);
    expect(isValidIpv4('255.255.255.255')).toBe(true);
    expect(isValidIpv4('256.1.1.1')).toBe(false);
    expect(isValidIpv4('1.2.3')).toBe(false);
    expect(isValidIpv4('01.2.3.4')).toBe(false);
    expect(isValidIpv4('999.999.1.1')).toBe(false);
  });
  it('canonicalizes', () => {
    expect(normalizeIpv4('192.168.001.001')).toBe('192.168.1.1');
  });
});

describe('IPv6', () => {
  it('validates', () => {
    expect(isValidIpv6('::1')).toBe(true);
    expect(isValidIpv6('::')).toBe(true);
    expect(isValidIpv6('2001:db8::1')).toBe(true);
    expect(isValidIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329')).toBe(true);
    expect(isValidIpv6('fe80::a634:d9ff:fec9:1b7f')).toBe(true);
    expect(isValidIpv6('::ffff:192.0.2.128')).toBe(true);
    expect(isValidIpv6('not an ip')).toBe(false);
    expect(isValidIpv6('12345::')).toBe(false);
    expect(isValidIpv6('1::2::3')).toBe(false);
    expect(isValidIpv6('::ffff:999.1.1.1')).toBe(false);
  });
  it('canonicalizes RFC 5952', () => {
    expect(normalizeIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329')).toBe('2001:db8::ff00:42:8329');
    expect(normalizeIpv6('::1')).toBe('::1');
    expect(normalizeIpv6('0:0:0:0:0:0:0:1')).toBe('::1');
    expect(normalizeIpv6('fe80:0:0:0:a634:d9ff:fec9:1b7f')).toBe('fe80::a634:d9ff:fec9:1b7f');
    expect(normalizeIpv6('2001:DB8::1')).toBe('2001:db8::1');
  });
  it('groups repeated identity', () => {
    expect(normalizeIpv6('::1')).toBe(normalizeIpv6('0:0:0:0:0:0:0:1'));
  });
});

describe('phone normalization', () => {
  it('E.164 normalization, country-aware', () => {
    expect(normalizePhone('+91 98765 43210')).toBe('+919876543210');
    expect(normalizePhone('098765 43210')).toBe('+919876543210');
    expect(normalizePhone('+91-9876543210')).toBe('+919876543210');
    expect(normalizePhone('+1 415 555 0132')).toBe('+14155550132');
  });
  it('groups repeated identity across formats', () => {
    expect(normalizePhone('+91 98765 43210')).toBe(normalizePhone('+91-9876543210'));
  });
});

describe('PAN', () => {
  it('uppercases', () => {
    expect(normalizePan('abcde1234f')).toBe('ABCDE1234F');
  });
});

describe('Aadhaar / card', () => {
  it('strips separators', () => {
    expect(normalizeAadhaar('2345 6789 0125')).toBe('234567890125');
    expect(normalizeAadhaar('2345-6789-0125')).toBe('234567890125');
    expect(normalizeCard('4111 1111 1111 1111')).toBe('4111111111111111');
    expect(normalizeCard('4111-1111-1111-1111')).toBe('4111111111111111');
  });
});
