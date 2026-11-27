import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildSanitizedCsv, parseCsv, safeExportCell } from '../../src/services/csv.js';
import { buildAuditJson } from '../../src/services/audit.js';

describe('spreadsheet formula-injection safe export', () => {
  it.each(['=1+1', '+1+1', '-1+1', '@SUM', '\t=x', '\r=x', '  =x', ' =x'])('guards %j', (cell) => {
    expect(safeExportCell(cell).transformed).toBe(true);
    expect(safeExportCell(cell).value.startsWith("'")).toBe(true);
  });
  it('leaves safe cells + pure numbers', () => {
    expect(safeExportCell('hello').transformed).toBe(false);
    expect(safeExportCell('-5').value).toBe('-5');
    expect(safeExportCell('42').value).toBe('42');
  });
  it('guards formulas through the complete CSV export path and preserves structure', () => {
    const source = 'name,value\nA,"=1+1"\nB," +SUM(A1)"\nC,"@cmd"\nD,-5\nE,"safe, comma"';
    const result = buildSanitizedCsv(source);
    const reparsed = parseCsv(result.csv);
    expect(result.rowCount).toBe(6);
    expect(result.columnCount).toBe(2);
    expect(result.exportSafetyTransforms).toBe(3);
    expect(reparsed.rows).toEqual([
      ['name', 'value'],
      ['A', "'=1+1"],
      ['B', "' +SUM(A1)"],
      ['C', "'@cmd"],
      ['D', '-5'],
      ['E', 'safe, comma'],
    ]);
  });
});

describe('object URL lifecycle', () => {
  afterEach(() => vi.restoreAllMocks());
  it('tracks + revokes object URLs', async () => {
    const created: string[] = [];
    const revoked: string[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      const u = `blob:mock-${created.length}`;
      created.push(u);
      return u;
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((u: string) => {
      revoked.push(u);
    });
    const dl = await import('../../src/services/download.js');
    const url = dl.createTrackedObjectUrl(new Blob(['x']));
    expect(created).toContain(url);
    expect(dl.activeObjectUrlCount()).toBeGreaterThan(0);
    dl.revokeObjectUrl(url);
    expect(revoked).toContain(url);
    // revoke-all clears tracking
    dl.createTrackedObjectUrl(new Blob(['y']));
    dl.revokeAllObjectUrls();
    expect(dl.activeObjectUrlCount()).toBe(0);
  });
});

describe('audit JSON safety', () => {
  it('no raw fields', () => {
    const json = buildAuditJson(null);
    expect(JSON.parse(json).audit).toBeNull();
  });
});
