import { describe, it, expect } from 'vitest';
import { detect } from '../../../src/core/index.js';
import { ENTITY_TYPES } from '../../../src/contracts/index.js';
import { SAMPLE_TEXT } from '../../../src/assets/sample.js';

describe('detect: emails', () => {
  it('finds emails with correct offsets', () => {
    const text = 'Contact alice@example.com or bob.smith@work.co.uk.';
    const { occurrences } = detect(text);
    const emails = occurrences.filter((o) => o.type === 'email');
    expect(emails.length).toBe(2);
    const e = emails[0]!;
    expect(text.slice(e.start, e.end)).toBe('alice@example.com');
    expect(e.value).toBe('alice@example.com');
    expect(e.normalized).toBe('alice@example.com');
    expect(e.validationStatus).toBe('valid');
    expect(e.ruleId).toBeTruthy();
  });
  it('detects repeated + case variants as same normalized', () => {
    const { occurrences } = detect('a@x.com A@x.com a@x.com');
    const emails = occurrences.filter((o) => o.type === 'email');
    expect(emails.length).toBe(3);
    expect(new Set(emails.map((e) => e.normalized)).size).toBe(1);
  });
});

describe('detect: phone', () => {
  it('finds Indian + international formats', () => {
    const text = '+91 98765 43210, +91-9876543210, 098765 43210, +1 415 555 0132, +44 20 7946 0958';
    const phones = detect(text).occurrences.filter((o) => o.type === 'phone');
    expect(phones.length).toBeGreaterThanOrEqual(4);
    expect(phones.every((p) => p.normalized.startsWith('+'))).toBe(true);
  });
  it('does not flag harmless short numbers', () => {
    expect(detect('order 12345, qty 42').occurrences.filter((o) => o.type === 'phone').length).toBe(0);
  });
});

describe('detect: IPv4', () => {
  it('finds valid IPv4, rejects invalid', () => {
    const { occurrences } = detect('from 192.168.1.42 to 8.8.8.8 bad 999.999.1.1');
    const v4 = occurrences.filter((o) => o.type === 'ipv4');
    expect(v4.map((o) => o.value)).toEqual(['192.168.1.42', '8.8.8.8']);
  });
});

describe('detect: IPv6', () => {
  it('finds IPv6 forms', () => {
    const { occurrences } = detect(
      'lo ::1 link fe80::a634:d9ff:fec9:1b7f full 2001:0db8:0000:0000:0000:ff00:0042:8329 mapped ::ffff:192.0.2.128',
    );
    const v6 = occurrences.filter((o) => o.type === 'ipv6');
    expect(v6.length).toBeGreaterThanOrEqual(4);
    expect(v6.some((o) => o.normalized === '::1')).toBe(true);
  });
  it('groups ::1 with expanded form', () => {
    const { occurrences } = detect('::1 and 0:0:0:0:0:0:0:1');
    const v6 = occurrences.filter((o) => o.type === 'ipv6');
    expect(new Set(v6.map((o) => o.normalized)).size).toBe(1);
  });
});

describe('detect: Indian PAN', () => {
  it('finds PAN format, case-insensitive', () => {
    const { occurrences } = detect('PAN ABCDE1234F and abcde1234f');
    const pans = occurrences.filter((o) => o.type === 'pan');
    expect(pans.length).toBe(2);
    expect(new Set(pans.map((p) => p.normalized))).toEqual(new Set(['ABCDE1234F']));
  });
});

describe('detect: Aadhaar', () => {
  it('finds 12-digit + grouped forms, checksum status', () => {
    const { occurrences } = detect('Aadhaar 2345 6789 0124 and 987654321096');
    const aa = occurrences.filter((o) => o.type === 'aadhaar');
    expect(aa.length).toBe(2);
    expect(aa.every((a) => a.validationStatus === 'valid')).toBe(true);
  });
  it('emits format match with unverified checksum but rejects embedded digits', () => {
    const { occurrences } = detect('num 234567890123 not embedded 12342345678901234');
    const aa = occurrences.filter((o) => o.type === 'aadhaar');
    expect(aa.some((a) => a.value === '234567890123')).toBe(true);
    expect(aa.some((a) => a.validationStatus === 'unverified')).toBe(true);
  });
  it('rejects 12-digit starting with 0 or 1', () => {
    expect(detect('012345678901').occurrences.filter((o) => o.type === 'aadhaar').length).toBe(0);
  });
});

describe('detect: credit card + Luhn', () => {
  it('finds Luhn-valid cards, grouped or plain', () => {
    const { occurrences } = detect('4111 1111 1111 1111 and 4111111111111111 and 378282246310005');
    const cards = occurrences.filter((o) => o.type === 'credit_card');
    expect(cards.length).toBe(3);
  });
  it('rejects invalid card candidates (Luhn false-positive prevention)', () => {
    const { occurrences } = detect('4111 1111 1111 1112 1234 5678 9012 3456 1234567890123456');
    expect(occurrences.filter((o) => o.type === 'credit_card').length).toBe(0);
    expect(occurrences.filter((o) => o.type === 'aadhaar').length).toBe(0);
  });
  it('rejects degenerate repeated-digit candidates even when Luhn passes', () => {
    const occurrences = detect('0000000000000000 4444444444444444').occurrences;
    expect(occurrences.filter((o) => o.type === 'credit_card')).toEqual([]);
  });
  it('rejects random numeric strings of card length', () => {
    expect(detect('9999999999999999').occurrences.filter((o) => o.type === 'credit_card').length).toBe(0);
  });
  it('does not treat dates / harmless numbers as cards', () => {
    const { occurrences } = detect('2026-11-27 0042 3.14159 1000000 4999.00');
    expect(occurrences.filter((o) => o.type === 'credit_card').length).toBe(0);
  });
});

describe('offsets use UTF-16 code units', () => {
  it('offsets account for surrogate pairs', () => {
    // 😀 is 2 UTF-16 code units.
    const text = '😀 alice@example.com';
    const e = detect(text).occurrences.find((o) => o.type === 'email')!;
    expect(text.slice(e.start, e.end)).toBe('alice@example.com');
    expect(e.start).toBe(3); // 2 for emoji + 1 space
  });
});

describe('counts', () => {
  it('computes per-category totals + unique', () => {
    const r = detect('a@x.com a@x.com b@x.com +91 98765 43210');
    expect(r.countsByType.email).toBe(3);
    expect(r.uniqueCountsByType.email).toBe(2);
    expect(r.totalOccurrences).toBe(4);
    expect(r.totalUnique).toBe(3); // 2 emails + 1 phone
  });
  it('zero counts for all types', () => {
    const r = detect('plain text no pii');
    expect(Object.keys(r.countsByType).sort()).toEqual([...ENTITY_TYPES].sort());
    expect(r.totalOccurrences).toBe(0);
  });
});

describe('CSV document kind', () => {
  it('does not match PII across cell boundaries', () => {
    // 4-digit chunks in separate cells must not form a 16-digit card.
    const csv = '4111,1111,1111,1111';
    expect(
      detect(csv, { documentKind: 'csv' }).occurrences.filter((o) => o.type === 'credit_card').length,
    ).toBe(0);
    // but as text it would... (it can't as commas break card class) still 0; verify email inside cell works:
    expect(
      detect('name,email\nx,a@x.com', { documentKind: 'csv' }).occurrences.some((o) => o.type === 'email'),
    ).toBe(true);
  });
  it('keeps offsets in original source', () => {
    const csv = '"name","email"\n"Alice","alice@x.com"';
    const e = detect(csv, { documentKind: 'csv' }).occurrences.find((o) => o.type === 'email')!;
    expect(csv.slice(e.start, e.end)).toBe('alice@x.com');
  });
});

describe('noisy synthetic sample', () => {
  it('detects every mandatory type + repeated identities', () => {
    const r = detect(SAMPLE_TEXT);
    const types = new Set(r.occurrences.map((o) => o.type));
    for (const t of ENTITY_TYPES) {
      expect(types.has(t), `missing ${t}`).toBe(true);
    }
    // invalid card candidates not emitted
    expect(r.occurrences.some((o) => o.value.replace(/[ -]/g, '') === '4111111111111112')).toBe(false);
    // repeated email grouped
    const emails = r.occurrences.filter((o) => o.type === 'email' && o.normalized === 'asha.rao@example.com');
    expect(emails.length).toBeGreaterThanOrEqual(2);
  });
});

describe('no-space Indian phone', () => {
  it('+919876543210 is phone not aadhaar', () => {
    const o = detect('+919876543210').occurrences;
    expect(o.some((x) => x.type === 'phone' && x.normalized === '+919876543210')).toBe(true);
    expect(o.some((x) => x.type === 'aadhaar')).toBe(false);
  });
});
