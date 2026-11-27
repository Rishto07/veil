import { describe, it, expect } from 'vitest';
import { handleRequest, resetWorkerSession } from '../../../src/workers/handleRequest.js';
import { ENTITY_TYPES } from '../../../src/contracts/index.js';

const ALL = [...ENTITY_TYPES];

describe('worker handleRequest', () => {
  it('reset returns ok + clears mappings', () => {
    const r = handleRequest({ requestId: 'x', kind: 'reset' });
    expect(r).toEqual({ requestId: 'x', kind: 'reset', ok: true });
  });

  it('processes text with request id echo', () => {
    const resp = handleRequest({
      requestId: 'req_42',
      kind: 'process',
      payload: { source: 'a@x.com', mode: 'full_mask', selectedCategories: ALL, documentKind: 'text' },
    });
    expect(resp.requestId).toBe('req_42');
    expect(resp.ok).toBe(true);
    if (resp.ok && resp.kind === 'process') {
      expect(resp.result.redaction.sanitizedText).toBe('[REDACTED]');
      expect(resp.result.detection.totalOccurrences).toBe(1);
      expect(resp.result.audit.redactedCount).toBe(1);
      expect(typeof resp.result.durationMs).toBe('number');
    }
  });

  it('missing payload -> error, not fabricated results', () => {
    const resp = handleRequest({ requestId: 'x', kind: 'process' });
    expect(resp.ok).toBe(false);
  });

  it('consistent pseudonymization across CSV rows/columns', () => {
    const resp = handleRequest({
      requestId: '1',
      kind: 'process',
      payload: {
        source: 'a@x.com,x\na@x.com,y',
        mode: 'pseudonymize',
        selectedCategories: ['email'],
        documentKind: 'csv',
        produceSanitizedCsv: true,
      },
    });
    if (!resp.ok || resp.kind !== 'process') throw new Error('fail');
    expect(resp.result.sanitizedCsv!.match(/EMAIL_1/g)!.length).toBe(2);
  });

  it('keeps pseudonyms stable across requests until an explicit reset', () => {
    resetWorkerSession();
    const process = (source: string) => {
      const response = handleRequest({
        requestId: source,
        kind: 'process',
        payload: {
          source,
          mode: 'pseudonymize',
          selectedCategories: ['email'],
          documentKind: 'text',
        },
      });
      if (!response.ok || response.kind !== 'process') throw new Error('processing failed');
      return response.result.redaction.sanitizedText;
    };

    expect(process('a@x.com b@x.com')).toBe('EMAIL_1 EMAIL_2');
    expect(process('z@x.com a@x.com b@x.com')).toBe('EMAIL_3 EMAIL_1 EMAIL_2');
    resetWorkerSession();
    expect(process('a@x.com')).toBe('EMAIL_1');
  });

  it('reset clears pseudonym state', () => {
    resetWorkerSession();
    const resp = handleRequest({
      requestId: '1',
      kind: 'process',
      payload: {
        source: 'a@x.com',
        mode: 'pseudonymize',
        selectedCategories: ['email'],
        documentKind: 'text',
      },
    });
    if (resp.ok && resp.kind === 'process') expect(resp.result.redaction.sanitizedText).toBe('EMAIL_1');
  });
});
