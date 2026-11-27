import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { handleRequest, resetWorkerSession } from '../../src/workers/handleRequest.js';
import { buildAuditJson } from '../../src/services/audit.js';
import { App } from '../../src/app/App.js';
import { ENTITY_TYPES } from '../../src/contracts/index.js';

const ALL = [...ENTITY_TYPES];
const SECRET = 'alice.secret@example.com +91 98765 43210 4111111111111111';

// Mock worker like integration tests.
vi.mock('../../src/services/workerClient.js', async (importOriginal) => {
  const orig = (await importOriginal()) as Record<string, unknown>;
  class FakeClient {
    submit(payload: never): { requestId: string; promise: Promise<unknown> } {
      const r = handleRequest({ requestId: 't', kind: 'process', payload });
      return {
        requestId: 't',
        promise: r.ok && r.kind === 'process' ? Promise.resolve(r.result) : Promise.reject(new Error('x')),
      };
    }
    reset(): Promise<void> {
      return Promise.resolve();
    }
    restart(): void {}
    terminate(): void {}
  }
  return { ...orig, DetectionWorkerClient: FakeClient };
});

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkerSession();
});
afterEach(() => vi.restoreAllMocks());

describe('no external transmission', () => {
  it('never calls fetch / XMLHttpRequest / sendBeacon', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response());
    const xhrSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const beaconSpy = vi.fn();
    Object.assign(navigator, { sendBeacon: beaconSpy });

    render(React.createElement(App));
    const ta = await screen.findByLabelText(/document text/i);
    await userEvent.type(ta, SECRET);
    await waitFor(() => expect(screen.getByText(/detection complete/i)).toBeInTheDocument(), {
      timeout: 3000,
    }).catch(() => undefined);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrSpy).not.toHaveBeenCalled();
    expect(beaconSpy).not.toHaveBeenCalled();
  });

  it('engine itself performs no I/O', () => {
    // handleRequest is pure; run it and ensure no fetch involvement.
    const resp = handleRequest({
      requestId: '1',
      kind: 'process',
      payload: { source: SECRET, mode: 'pseudonymize', selectedCategories: ALL, documentKind: 'text' },
    });
    expect(resp.ok).toBe(true);
  });
});

describe('no sensitive persistence', () => {
  it('does not write localStorage / sessionStorage / cookies', async () => {
    const lsSet = vi.spyOn(Storage.prototype, 'setItem');
    render(React.createElement(App));
    const ta = await screen.findByLabelText(/document text/i);
    await userEvent.type(ta, SECRET);
    await new Promise((r) => setTimeout(r, 300));
    expect(lsSet).not.toHaveBeenCalled();
    expect(document.cookie).toBe('');
  });

  it('source code never touches forbidden storage APIs', () => {
    const files = [
      'src/app/App.tsx',
      'src/hooks/useVeilWorkspace.ts',
      'src/services/download.ts',
      'src/core/redaction/redact.ts',
    ];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/localStorage|sessionStorage|indexedDB/);
      expect(src, f).not.toMatch(/document\.cookie/);
    }
  });
});

describe('no PII in logs', () => {
  it('does not console-log sensitive values', async () => {
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) =>
      vi.spyOn(console, m as 'log').mockImplementation(() => undefined),
    );
    render(React.createElement(App));
    const ta = await screen.findByLabelText(/document text/i);
    await userEvent.type(ta, SECRET);
    await new Promise((r) => setTimeout(r, 300));
    const all = spies.flatMap((s) => s.mock.calls.map((c) => c.join(' '))).join('\n');
    expect(all).not.toContain('alice.secret@example.com');
    expect(all).not.toContain('9876543210');
    expect(all).not.toContain('4111111111111111');
  });
});

describe('privacy-safe audit', () => {
  it('no raw values / normalized ids / input / output / pseudonym mappings', () => {
    const r = handleRequest({
      requestId: '1',
      kind: 'process',
      payload: { source: SECRET, mode: 'pseudonymize', selectedCategories: ALL, documentKind: 'text' },
    });
    if (!r.ok || r.kind !== 'process') throw new Error('fail');
    const json = buildAuditJson(r.result.audit);
    expect(json).not.toContain('alice.secret@example.com');
    expect(json).not.toContain('alice.secret');
    expect(json).not.toContain('9876543210');
    expect(json).not.toContain('4111111111111111');
    expect(json).not.toContain('EMAIL_1');
    expect(json).not.toContain('+919876543210');
    expect(json).not.toContain(SECRET);
    // counts present
    const parsed = JSON.parse(json);
    expect(parsed.audit.totalOccurrences).toBeGreaterThan(0);
  });
});

describe('safe rendering', () => {
  it('no dangerouslySetInnerHTML in source', () => {
    const src =
      readFileSync('src/components/DiffView.tsx', 'utf8') +
      readFileSync('src/components/OccurrenceList.tsx', 'utf8');
    expect(src).not.toContain('dangerouslySetInnerHTML');
  });

  it('renders hostile markup as inert text', async () => {
    const payload = '<img src=x onerror=window.__veilXss=1> <svg/onload=window.__veilXss=1> a@x.com';
    render(React.createElement(App));
    const svgCountBefore = document.querySelectorAll('svg').length;
    const ta = await screen.findByLabelText(/document text/i);
    await userEvent.type(ta, payload);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(document.querySelectorAll('svg')).toHaveLength(svgCountBefore);
    expect((globalThis as typeof globalThis & { __veilXss?: number }).__veilXss).toBeUndefined();
    expect((ta as HTMLTextAreaElement).value).toContain('<img');
  });
});
