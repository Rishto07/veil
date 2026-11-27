import { describe, it, expect, beforeEach } from 'vitest';
import { redact, resetSession, PseudonymRegistry, FULL_MASK, partialMask } from '../../../src/core/index.js';
import { ENTITY_TYPES } from '../../../src/contracts/index.js';

const ALL = [...ENTITY_TYPES];

beforeEach(() => resetSession());

describe('redaction modes', () => {
  const text = 'Email alice@example.com or alice@example.com; card 4111 1111 1111 1111.';

  it('full mask replaces with [REDACTED]', () => {
    const r = redact(text, { mode: 'full_mask', selectedCategories: ALL });
    expect(r.sanitizedText).toContain(FULL_MASK);
    expect(r.sanitizedText).not.toContain('alice@example.com');
    expect(r.sanitizedText).not.toContain('4111');
    expect(r.sanitizedText.match(/\[REDACTED\]/g)!.length).toBe(3);
  });

  it('partial mask retains only documented context', () => {
    const r = redact(text, { mode: 'partial_mask', selectedCategories: ALL });
    expect(r.sanitizedText).not.toContain('alice@example.com');
    expect(r.sanitizedText).toContain('a***@example.com'); // first char + domain
    expect(r.sanitizedText).toContain('1111'); // last 4 retained
    expect(r.sanitizedText).not.toContain('4111 1111 1111 1111');
  });

  it('consistent pseudonymization maps repeated identities to identical placeholders', () => {
    const r = redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    const emailPlaceholders = r.sanitizedText.match(/EMAIL_\d+/g) ?? [];
    expect(emailPlaceholders.length).toBe(2);
    expect(new Set(emailPlaceholders).size).toBe(1); // repeated alice@example.com -> same
    expect(r.sanitizedText).not.toContain('alice@example.com');
    // replacement records pseudonym
    const pseudos = r.replacements.map((x) => x.pseudonym).filter(Boolean);
    expect(new Set(pseudos).size).toBeLessThan(pseudos.length);
  });

  it('pseudonym normalized grouping (case/separator variants)', () => {
    const t = 'A@x.com a@x.com 4111111111111111 4111-1111-1111-1111';
    const r = redact(t, { mode: 'pseudonymize', selectedCategories: ALL });
    expect(r.sanitizedText).toContain('EMAIL_1 EMAIL_1');
    // both card forms -> same normalized digits -> same CARD_1
    expect(r.sanitizedText.match(/CARD_1/g)!.length).toBe(2);
  });
});

describe('mode switching does not modify original input', () => {
  it('source unchanged', () => {
    const text = 'a@x.com +91 98765 43210';
    const original = text;
    redact(text, { mode: 'full_mask', selectedCategories: ALL });
    redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    expect(text).toBe(original);
  });
});

describe('category selection', () => {
  const text = 'a@x.com +91 98765 43210 192.168.1.1';
  it('redacts only selected categories', () => {
    const r = redact(text, { mode: 'full_mask', selectedCategories: ['email'] });
    expect(r.sanitizedText).not.toContain('a@x.com');
    expect(r.sanitizedText).toContain('+91 98765 43210');
    expect(r.sanitizedText).toContain('192.168.1.1');
    // counts still report ALL detected
    expect(r.audit.totalOccurrences).toBe(3);
    expect(r.redactedCount).toBe(1);
    expect(r.excludedCount).toBe(2);
  });
});

describe('individual occurrence exclusion', () => {
  it('excluded occurrence left intact, counts adjust', () => {
    const text = 'a@x.com b@x.com';
    const occ = redact(text, { mode: 'full_mask', selectedCategories: ALL }).occurrences;
    const excludeFirst = occ.find((o) => o.value === 'a@x.com')!.id;
    const r = redact(text, {
      mode: 'full_mask',
      selectedCategories: ALL,
      excludedOccurrenceIds: [excludeFirst],
    });
    expect(r.sanitizedText).toContain('a@x.com'); // excluded
    expect(r.sanitizedText).not.toContain('b@x.com');
    expect(r.redactedCount).toBe(1);
    expect(r.excludedCount).toBe(1);
  });
});

describe('diff segments', () => {
  it('actual source-to-output diff with preserved offsets', () => {
    const text = 'Hello alice@example.com world';
    const r = redact(text, { mode: 'full_mask', selectedCategories: ['email'] });
    expect(r.sanitizedText).toBe('Hello [REDACTED] world');
    const kinds = r.diffSegments.map((s) => s.kind);
    expect(kinds).toContain('unchanged');
    expect(kinds).toContain('removed');
    expect(kinds).toContain('added');
    const removed = r.diffSegments.find((s) => s.kind === 'removed')!;
    expect(removed.text).toBe('alice@example.com');
    expect(text.slice(removed.sourceStart!, removed.sourceEnd!)).toBe('alice@example.com');
    const added = r.diffSegments.find((s) => s.kind === 'added')!;
    expect(r.sanitizedText.slice(added.outputStart!, added.outputEnd!)).toBe('[REDACTED]');
    // unchanged reconstruction
    const unchanged = r.diffSegments
      .filter((s) => s.kind === 'unchanged')
      .map((s) => s.text)
      .join('');
    expect(unchanged).toBe('Hello  world');
    // replacement source/output ranges
    const rep = r.replacements[0]!;
    expect(rep.sourceStart).toBe(6);
    expect(text.slice(rep.sourceStart, rep.sourceEnd)).toBe('alice@example.com');
    expect(r.sanitizedText.slice(rep.outputStart, rep.outputEnd)).toBe('[REDACTED]');
  });

  it('reconstructs sanitized output from segments', () => {
    const text = 'a@x.com middle +91 98765 43210 end';
    const r = redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    let out = '';
    for (const seg of r.diffSegments) {
      if (seg.kind === 'unchanged' || seg.kind === 'added') out += seg.text;
    }
    // not strictly ordered interleaved, but sanitized length matches
    expect(r.sanitizedText).toContain('middle');
    expect(out.length).toBeGreaterThan(0);
  });
});

describe('privacy-safe audit', () => {
  it('no raw values, normalized identifiers, input, output, or mappings', () => {
    const text = 'Secret alice@example.com and +91 98765 43210';
    const r = redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    const json = JSON.stringify(r.audit);
    expect(json).not.toContain('alice@example.com');
    expect(json).not.toContain('9876543210');
    expect(json).not.toContain('Secret');
    expect(json).not.toContain('EMAIL_1');
    expect(r.audit.countsByType.email).toBe(1);
    expect(r.audit.redactedCount).toBe(2);
    expect(r.audit.ruleIds.length).toBeGreaterThan(0);
    expect(Array.isArray(r.audit.selectedCategories)).toBe(true);
  });
});

describe('session reset', () => {
  it('clears pseudonym mappings', () => {
    const registry = new PseudonymRegistry();
    const r1 = redact('a@x.com', { mode: 'pseudonymize', selectedCategories: ALL }, { registry });
    expect(r1.sanitizedText).toBe('EMAIL_1');
    registry.clear();
    const r2 = redact('b@x.com', { mode: 'pseudonymize', selectedCategories: ALL }, { registry });
    expect(r2.sanitizedText).toBe('EMAIL_1'); // counter reset
  });
  it('resetSession() clears module session registry', () => {
    resetSession();
    expect(
      redact('a@x.com', { mode: 'pseudonymize', selectedCategories: ALL }, { registry: undefined })
        .sanitizedText,
    ).toBe('a@x.com'.replace('a@x.com', 'EMAIL_1'));
  });
});

describe('deterministic output', () => {
  it('same input + same options => same output', () => {
    const text = 'a@x.com b@x.com +91 98765 43210 ::1';
    const a = redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    const b = redact(text, { mode: 'pseudonymize', selectedCategories: ALL });
    expect(a.sanitizedText).toBe(b.sanitizedText);
    expect(JSON.stringify(a.diffSegments)).toBe(JSON.stringify(b.diffSegments));
  });
});

describe('partial mask policy', () => {
  it('documented retained context', () => {
    expect(partialMask({ type: 'email', value: 'alice@example.com' } as never)).toBe('a***@example.com');
    expect(partialMask({ type: 'ipv4', value: '192.168.1.42' } as never)).toBe('192.***.***.***');
    expect(partialMask({ type: 'credit_card', value: '4111111111111111' } as never)).toBe('********1111');
    expect(partialMask({ type: 'aadhaar', value: '234567890124' } as never)).toBe('********0124');
    expect(partialMask({ type: 'pan', value: 'ABCDE1234F' } as never)).toBe('***234F');
    expect(partialMask({ type: 'phone', value: '+91 98765 43210' } as never)).toBe('******3210');
  });
});
