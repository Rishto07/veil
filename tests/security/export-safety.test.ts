import { describe, it, expect, vi, afterEach } from 'vitest';
import { safeExportCell } from '../../src/services/csv.js';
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
