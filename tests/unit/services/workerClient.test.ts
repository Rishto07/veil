import { describe, it, expect, vi } from 'vitest';
import {
  DetectionWorkerClient,
  WorkerCancelledError,
  WorkerFailureError,
} from '../../../src/services/workerClient.js';
import type { WorkerResponse, WorkerProcessResult } from '../../../src/contracts/index.js';

class FakeWorker {
  listeners: Record<string, Array<(e: MessageEvent) => void>> = {};
  posted: unknown[] = [];
  terminated = false;
  postMessage(msg: unknown): void {
    this.posted.push(msg);
  }
  terminate(): void {
    this.terminated = true;
  }
  addEventListener(type: string, l: (e: MessageEvent) => void): void {
    (this.listeners[type] ??= []).push(l);
  }
  removeEventListener(type: string, l: (e: MessageEvent) => void): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((x) => x !== l);
  }
  emit(type: string, data: unknown): void {
    for (const l of this.listeners[type] ?? []) l({ data } as MessageEvent);
  }
}

const dummyResult: WorkerProcessResult = {
  detection: {
    source: '',
    occurrences: [],
    countsByType: {} as never,
    uniqueCountsByType: {} as never,
    totalOccurrences: 0,
    totalUnique: 0,
    scannedLength: 0,
    durationMs: 0,
  },
  redaction: {
    source: '',
    sanitizedText: 'ok',
    replacements: [],
    diffSegments: [],
    occurrences: [],
    redactedCount: 0,
    excludedCount: 0,
    redactedCountsByType: {} as never,
    audit: {} as never,
  },
  audit: {} as never,
  durationMs: 1,
};

function makeClient(): { client: DetectionWorkerClient; worker: FakeWorker } {
  const worker = new FakeWorker();
  const client = new DetectionWorkerClient(() => worker);
  return { client, worker };
}

const payload = {
  source: 'a@x.com',
  mode: 'full_mask' as const,
  selectedCategories: ['email' as const],
  documentKind: 'text' as const,
};

describe('DetectionWorkerClient', () => {
  it('generates request ids + resolves latest', async () => {
    const { client, worker } = makeClient();
    const { requestId, promise } = client.submit(payload);
    expect(requestId).toBeTruthy();
    expect(worker.posted.length).toBe(1);
    const msg = worker.posted[0] as { requestId: string; kind: string };
    expect(msg.kind).toBe('process');
    const response: WorkerResponse = { requestId, kind: 'process', ok: true, result: dummyResult };
    worker.emit('message', response);
    await expect(promise).resolves.toMatchObject({ durationMs: 1 });
  });

  it('STALE RESPONSES ARE DROPPED + earlier pending cancelled', async () => {
    const { client, worker } = makeClient();
    const first = client.submit(payload);
    const second = client.submit(payload); // newer request supersedes first
    // first was cancelled because second was submitted
    await expect(first.promise).rejects.toBeInstanceOf(WorkerCancelledError);
    // a stale response for first after second issued is ignored
    worker.emit('message', { requestId: first.requestId, kind: 'process', ok: true, result: dummyResult });
    // resolve second
    worker.emit('message', { requestId: second.requestId, kind: 'process', ok: true, result: dummyResult });
    await expect(second.promise).resolves.toMatchObject({ durationMs: 1 });
  });

  it('stale response for unknown request id ignored', () => {
    const { client, worker } = makeClient();
    expect(() =>
      worker.emit('message', { requestId: 'nope', kind: 'process', ok: true, result: dummyResult }),
    ).not.toThrow();
    expect(client).toBeTruthy();
  });

  it('worker failure surfaces error, no fabricated results', async () => {
    const { client, worker } = makeClient();
    const { promise } = client.submit(payload);
    const reqId = (worker.posted[0] as { requestId: string }).requestId;
    worker.emit('message', { requestId: reqId, kind: 'process', ok: false, error: 'boom' });
    await expect(promise).rejects.toBeInstanceOf(WorkerFailureError);
  });

  it('worker `error` event rejects pending', async () => {
    const { client, worker } = makeClient();
    const { promise } = client.submit(payload);
    worker.emit('error', {});
    await expect(promise).rejects.toBeInstanceOf(WorkerFailureError);
  });

  it('reset sends reset message + resolves', async () => {
    const { client, worker } = makeClient();
    const p = client.reset();
    const msg = worker.posted[0] as { requestId: string; kind: string };
    expect(msg.kind).toBe('reset');
    worker.emit('message', { requestId: msg.requestId, kind: 'reset', ok: true });
    await expect(p).resolves.toBeUndefined();
  });

  it('terminate stops worker + rejects pending', async () => {
    const { client, worker } = makeClient();
    const { promise } = client.submit(payload);
    client.terminate();
    expect(worker.terminated).toBe(true);
    await expect(promise).rejects.toBeInstanceOf(WorkerCancelledError);
  });

  it('restart recreates worker', () => {
    const worker = new FakeWorker();
    const factory = vi.fn(() => worker);
    const client = new DetectionWorkerClient(factory);
    client.restart();
    expect(factory).toHaveBeenCalledTimes(2);
    expect(worker.terminated).toBe(true);
  });
});
