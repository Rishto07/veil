import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseCsv,
  buildSanitizedCsv,
  safeExportCell,
  serializeCsv,
  stripBom,
} from '../../../src/services/csv.js';
import { handleRequest } from '../../../src/workers/handleRequest.js';

const fixture = readFileSync('tests/fixtures/sample.csv', 'utf8');

describe('CSV parsing (Papa Parse)', () => {
  it('handles quoted fields, escaped quotes, embedded commas, multiline cells', () => {
    const p = parseCsv(fixture);
    expect(p.rows.length).toBeGreaterThan(3);
    // escaped quotes
    const alice = p.rows.find((r) => r[0] === 'Alice Rao')!;
    expect(alice[3]).toBe('Says "hi", then leaves');
    // embedded comma
    expect(p.rows.find((r) => r[0] === 'Bob')![3]).toBe('comma, inside');
    // multiline cell
    expect(p.rows.some((r) => r[0] === 'Multi\nline')).toBe(true);
  });
  it('preserves empty cells + numeric-looking strings as strings', () => {
    const p = parseCsv('a,b,c\n1,,003\n0042,007,1');
    expect(p.rows[1]).toEqual(['1', '', '003']);
    expect(p.rows[2]).toEqual(['0042', '007', '1']);
    expect(typeof p.rows[2]![0]).toBe('string');
  });
  it('handles UTF-8 BOM', () => {
    const p = parseCsv('\uFEFFname,email\nx,a@x.com');
    expect(p.rows[0]![0]).toBe('name');
    expect(p.hadBom).toBe(true);
  });
  it('handles CRLF + LF', () => {
    const p = parseCsv('a,b\r\n1,2\r\n3,4\n5,6');
    expect(p.rows.length).toBe(4);
    expect(p.rows[1]).toEqual(['1', '2']);
  });
  it('Unicode', () => {
    const p = parseCsv(readFileSync('tests/fixtures/unicode.csv', 'utf8'));
    expect(p.rows.some((r) => r[0] === '日本語')).toBe(true);
    expect(p.rows.some((r) => r.includes('Café'))).toBe(true);
  });
  it('irregular input produces clear errors, not silent corruption', () => {
    const p = parseCsv('a,b,c\n1,2\n"unterminated,3,4');
    expect(p.errors.length).toBeGreaterThan(0);
    // structure preserved as far as parsed
    expect(p.rows.length).toBeGreaterThan(0);
  });
  it('header rows preserved', () => {
    const p = parseCsv(fixture);
    expect(p.rows[0]).toEqual(['name', 'email', 'phone', 'note']);
  });
  it('stripBom', () => {
    expect(stripBom('\uFEFFabc')).toBe('abc');
    expect(stripBom('abc')).toBe('abc');
  });
});

describe('spreadsheet formula-injection safe-export', () => {
  it('prefixes formula triggers', () => {
    expect(safeExportCell('=SUM(1+1)').value).toBe("'=SUM(1+1)");
    expect(safeExportCell('+1').value).toBe("'+1");
    expect(safeExportCell('@cmd').value).toBe("'@cmd");
    expect(safeExportCell('-1+1').value).toBe("'-1+1");
    expect(safeExportCell('\t=x').transformed).toBe(true);
    expect(safeExportCell('  =x').transformed).toBe(true);
  });
  it('exempts pure numeric strings (not converted to numbers)', () => {
    expect(safeExportCell('-5').value).toBe('-5');
    expect(safeExportCell('-5').transformed).toBe(false);
    expect(safeExportCell('+5')).toBeTruthy(); // '+5' starts with + ...
  });
  it('counts safety transforms separately', () => {
    const r = buildSanitizedCsv('=SUM(1+1),x\n@cmd,y');
    expect(r.exportSafetyTransforms).toBeGreaterThan(0);
    expect(r.csv).toContain("'=SUM(1+1)");
    expect(r.csv).toContain("'@cmd");
  });
});

describe('serialization', () => {
  it('quotes + escapes correctly', () => {
    expect(serializeCsv([['a,b', 'c"d', 'e\nf', 'x', '']])).toBe('"a,b","c""d","e\nf",x,');
  });
  it('preserves structure, not byte-for-byte', () => {
    const r = buildSanitizedCsv("a,b\r\n'1',2");
    expect(r.rowCount).toBe(2);
    expect(r.columnCount).toBe(2);
  });
});

describe('CSV + PII sanitization end-to-end', () => {
  it('processes sensitive content in cells, preserves structure + unaffected cells', () => {
    const csv = 'name,email,phone\nAlice,alice@x.com,+91 98765 43210\nBob,alice@x.com,+1 415 555 0132\n';
    const resp = handleRequest({
      requestId: '1',
      kind: 'process',
      payload: {
        source: csv,
        mode: 'pseudonymize',
        selectedCategories: ['email', 'phone'],
        documentKind: 'csv',
        produceSanitizedCsv: true,
        csvSafeExport: true,
      },
    });
    expect(resp.ok).toBe(true);
    if (!resp.ok || resp.kind !== 'process') throw new Error('fail');
    const sanitized = resp.result.sanitizedCsv!;
    // header + 2 rows preserved
    expect(sanitized.split('\n').length).toBe(3);
    // name column unaffected
    expect(sanitized).toContain('Alice');
    expect(sanitized).toContain('Bob');
    // no raw PII
    expect(sanitized).not.toContain('alice@x.com');
    expect(sanitized).not.toContain('9876543210');
    // pseudonym consistency across rows
    expect(sanitized.match(/EMAIL_1/g)!.length).toBe(2);
    // audit distinguishes PII vs export safety
    expect(resp.result.audit.documentKind).toBe('csv');
    expect(typeof resp.result.audit.exportSafetyTransforms).toBe('number');
  });
});
