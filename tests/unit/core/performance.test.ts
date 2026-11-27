import { describe, it, expect } from 'vitest';
import { detect, redact } from '../../../src/core/index.js';
import { ENTITY_TYPES } from '../../../src/contracts/index.js';

describe('Performance and DoS Resistance', () => {
  it('handles very long input efficiently', () => {
    // Create a document with repeated PII patterns
    const baseText = 'Contact alice@example.com or call +91 98765 43210. ';
    const longText = baseText.repeat(1000); // ~60KB

    const start = performance.now();
    const result = detect(longText);
    const duration = performance.now() - start;

    expect(result.occurrences.length).toBeGreaterThan(0);
    // Should complete in reasonable time (less than 1 second for 60KB)
    expect(duration).toBeLessThan(1000);
  });

  it('handles pathological email-like input without catastrophic backtracking', () => {
    // This pattern could cause backtracking in naive regexes
    const pathological = 'a'.repeat(10000) + '@' + 'b'.repeat(10000) + '.com';

    const start = performance.now();
    const result = detect(pathological);
    const duration = performance.now() - start;

    // Should either find it or reject it quickly
    expect(duration).toBeLessThan(500);
  });

  it('handles long digit sequences efficiently', () => {
    const longDigits = '1'.repeat(50000);

    const start = performance.now();
    const result = detect(longDigits);
    const duration = performance.now() - start;

    // Should not find credit cards or aadhaar in random digits
    expect(result.occurrences.filter(o => o.type === 'credit_card').length).toBe(0);
    expect(result.occurrences.filter(o => o.type === 'aadhaar').length).toBe(0);
    expect(duration).toBeLessThan(500);
  });

  it('handles IPv6-like colon sequences', () => {
    const colonSeq = ':'.repeat(10000);

    const start = performance.now();
    const result = detect(colonSeq);
    const duration = performance.now() - start;

    expect(result.occurrences.filter(o => o.type === 'ipv6').length).toBe(0);
    expect(duration).toBeLessThan(500);
  });

  it('handles many @ signs', () => {
    const manyAt = 'a@'.repeat(5000) + 'b.com';

    const start = performance.now();
    const result = detect(manyAt);
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(500);
  });

  it('scales linearly with document size', () => {
    const baseText = 'Contact alice@example.com or call +91 98765 43210. IP: 192.168.1.1. ';
    const sizes = [100, 500, 1000, 2000];
    const durations: number[] = [];

    for (const mult of sizes) {
      const text = baseText.repeat(mult);
      const start = performance.now();
      detect(text);
      durations.push(performance.now() - start);
    }

    // Check roughly linear scaling (each 2x size should be < 4x time to account for variance)
    for (let i = 1; i < durations.length; i++) {
      const ratio = durations[i] / durations[i - 1];
      const sizeRatio = sizes[i] / sizes[i - 1];
      expect(ratio).toBeLessThan(sizeRatio * 3); // Allow generous overhead for small measurements
    }
  });

  it('redaction performance on large documents', () => {
    const baseText = 'Contact alice@example.com or call +91 98765 43210. Card: 4111 1111 1111 1111. ';
    const largeText = baseText.repeat(500); // ~30KB

    const start = performance.now();
    const result = redact(largeText, {
      mode: 'pseudonymize',
      selectedCategories: [...ENTITY_TYPES],
    });
    const duration = performance.now() - start;

    expect(result.sanitizedText.length).toBeGreaterThan(0);
    expect(duration).toBeLessThan(2000);
  });

  it('handles concurrent detections without interference', () => {
    // Multiple different PII types in one document
    const text = [
      'Emails: alice@example.com, bob@test.org, charlie@demo.net',
      'Phones: +91 98765 43210, +1 415 555 0132, +44 20 7946 0958',
      'IPs: 192.168.1.1, 10.0.0.1, ::1, 2001:db8::1',
      'IDs: ABCDE1234F, BNZAA2318Q',
      'Aadhaar: 2345 6789 0124, 987654321096',
      'Cards: 4111 1111 1111 1111, 5555 5555 5555 4444',
    ].join('\n');

    const start = performance.now();
    const result = detect(text);
    const duration = performance.now() - start;

    expect(result.occurrences.length).toBeGreaterThan(10);
    expect(duration).toBeLessThan(100);
  });

  it('repeated detections remain deterministic', () => {
    const text = 'alice@example.com +91 98765 43210 192.168.1.1 ';

    for (let i = 0; i < 100; i++) {
      const result = detect(text);
      expect(result.occurrences.length).toBe(3);
    }

  });
});

describe('Unicode and UTF-16 Offset Correctness', () => {
  it('handles emoji correctly in offsets', () => {
    const text = '😀 alice@example.com';
    const result = detect(text);
    const email = result.occurrences.find(o => o.type === 'email')!;

    // Emoji is 2 UTF-16 code units
    expect(text.slice(email.start, email.end)).toBe('alice@example.com');
    expect(email.start).toBe(3); // 2 for emoji + 1 space
  });

  it('handles complex emoji sequences', () => {
    const text = '👨‍👩‍👧‍👦 test@example.com';
    const result = detect(text);
    const email = result.occurrences.find(o => o.type === 'email')!;

    // Family emoji is 11 UTF-16 code units (4 chars + 3 ZWJ)
    expect(text.slice(email.start, email.end)).toBe('test@example.com');
    expect(email.start).toBe(12); // 11 for emoji + 1 space
  });

  it('handles CJK characters', () => {
    const text = '中文 test@example.com';
    const result = detect(text);
    const email = result.occurrences.find(o => o.type === 'email')!;

    // Each CJK char is 1 UTF-16 code unit (in BMP)
    expect(text.slice(email.start, email.end)).toBe('test@example.com');
    expect(email.start).toBe(3); // 2 CJK + 1 space
  });

  it('handles surrogate pairs in offsets', () => {
    // Characters outside BMP (like some emoji) use 2 UTF-16 code units
    const text = '𝔸 test@example.com'; // 𝔸 is U+1D538 (surrogate pair)
    const result = detect(text);
    const email = result.occurrences.find(o => o.type === 'email')!;

    expect(text.slice(email.start, email.end)).toBe('test@example.com');
    expect(email.start).toBe(3); // 2 for surrogate pair + 1 space
  });

  it('redaction preserves UTF-16 offsets', () => {
    const text = '😀 alice@example.com world';
    const result = redact(text, {
      mode: 'full_mask',
      selectedCategories: ['email'],
    });

    // Sanitized text should have correct replacements
    expect(result.sanitizedText).toBe('😀 [REDACTED] world');

    // Replacement offsets should be valid
    const rep = result.replacements[0]!;
    expect(text.slice(rep.sourceStart, rep.sourceEnd)).toBe('alice@example.com');
    expect(result.sanitizedText.slice(rep.outputStart, rep.outputEnd)).toBe('[REDACTED]');
  });
});
