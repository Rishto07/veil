import type {
  WorkerProcessRequest,
  WorkerProcessResult,
  WorkerRequest,
  WorkerResponse,
} from '../contracts/index.js';

export class WorkerCancelledError extends Error {
  constructor() {
    super('Request cancelled.');
    this.name = 'WorkerCancelledError';
  }
}

export class WorkerFailureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkerFailureError';
  }
}

type WorkerLike = {
  postMessage(message: unknown): void;
  terminate(): void;
  addEventListener(type: string, listener: (event: MessageEvent) => void): void;
  removeEventListener(type: string, listener: (event: MessageEvent) => void): void;
};

export type WorkerFactory = () => WorkerLike;

let requestCounter = 0;

/** Create a real Vite-bundled module worker. */
export function createDetectionWorker(): WorkerLike {
  return new Worker(new URL('../workers/detection.worker.ts', import.meta.url), { type: 'module' });
}

/**
 * Typed client for the detection worker.
 *
 * - Generates request identifiers.
 * - Drops stale responses (only the latest request resolves).
 * - Cancellation via promise rejection + stale-drop; obsolete work is ignored.
 * - Worker failures surface as errors; no fabricated results.
 */
export class DetectionWorkerClient {
  private worker: WorkerLike;
  private readonly factory: WorkerFactory;
  private latestRequestId = '';
  private readonly pending = new Map<
    string,
    { resolve: (v: WorkerProcessResult) => void; reject: (e: Error) => void }
  >();
  private readonly resetPending = new Map<string, { resolve: () => void; reject: (e: Error) => void }>();
  private disposed = false;

  private readonly onMessage = (event: MessageEvent): void => {
    const response = event.data as WorkerResponse;
    if (!response || typeof response.requestId !== 'string') {
      return;
    }
    if (response.kind === 'reset') {
      const p = this.resetPending.get(response.requestId);
      if (!p) return;
      this.resetPending.delete(response.requestId);
      if (response.ok) p.resolve();
      else p.reject(new WorkerFailureError(response.error));
      return;
    }
    // process response
    const entry = this.pending.get(response.requestId);
    if (!entry) {
      return; // already settled / cancelled
    }
    this.pending.delete(response.requestId);
    // Stale responses from older requests are dropped.
    if (response.requestId !== this.latestRequestId) {
      entry.reject(new WorkerCancelledError());
      return;
    }
    if (response.ok) {
      entry.resolve(response.result);
    } else {
      entry.reject(new WorkerFailureError(response.error));
    }
  };

  private readonly onError = (event: MessageEvent): void => {
    const message = (event as unknown as { message?: string }).message ?? 'Worker error.';
    this.failAll(new WorkerFailureError(message));
  };

  constructor(factory: WorkerFactory = createDetectionWorker) {
    this.factory = factory;
    this.worker = this.factory();
    this.attach(this.worker);
  }

  private attach(worker: WorkerLike): void {
    worker.addEventListener('message', this.onMessage);
    worker.addEventListener('error', this.onError);
    worker.addEventListener('messageerror', this.onError);
  }

  private detach(worker: WorkerLike): void {
    worker.removeEventListener('message', this.onMessage);
    worker.removeEventListener('error', this.onError);
    worker.removeEventListener('messageerror', this.onError);
  }

  private failAll(error: Error): void {
    for (const [, p] of this.pending) p.reject(error);
    this.pending.clear();
    for (const [, p] of this.resetPending) p.reject(error);
    this.resetPending.clear();
  }

  /** Submit a process request; returns request id + promise. Stale results are dropped. */
  submit(payload: WorkerProcessRequest): { requestId: string; promise: Promise<WorkerProcessResult> } {
    if (this.disposed) {
      return { requestId: '', promise: Promise.reject(new WorkerFailureError('Worker disposed.')) };
    }
    const requestId = `req_${++requestCounter}_${Date.now()}`;
    this.latestRequestId = requestId;
    // Cancel previously pending requests (obsolete operations).
    for (const [id, p] of this.pending) {
      if (id !== requestId) {
        p.reject(new WorkerCancelledError());
        this.pending.delete(id);
      }
    }
    const promise = new Promise<WorkerProcessResult>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
    });
    const message: WorkerRequest = { requestId, kind: 'process', payload };
    try {
      this.worker.postMessage(message);
    } catch (err) {
      this.pending.delete(requestId);
      const message2 = err instanceof Error ? err.message : 'Failed to post message to worker.';
      return { requestId, promise: Promise.reject(new WorkerFailureError(message2)) };
    }
    return { requestId, promise };
  }

  /** Process and resolve only with the latest result; stale results reject as cancelled. */
  processLatest(payload: WorkerProcessRequest): Promise<WorkerProcessResult> {
    return this.submit(payload).promise;
  }

  /** Reset worker session state (clears pseudonym mappings). */
  reset(): Promise<void> {
    if (this.disposed) {
      return Promise.resolve();
    }
    const requestId = `reset_${++requestCounter}`;
    const promise = new Promise<void>((resolve, reject) => {
      this.resetPending.set(requestId, { resolve, reject });
    });
    try {
      this.worker.postMessage({ requestId, kind: 'reset' } satisfies WorkerRequest);
    } catch {
      this.resetPending.delete(requestId);
      return Promise.resolve();
    }
    return promise;
  }

  /** Terminate worker and reset all pending state. */
  terminate(): void {
    this.disposed = true;
    this.failAll(new WorkerCancelledError());
    this.detach(this.worker);
    try {
      this.worker.terminate();
    } catch {
      // ignore
    }
  }

  /** Terminate + recreate worker (clear session worker state). */
  restart(): void {
    this.terminate();
    this.disposed = false;
    this.worker = this.factory();
    this.attach(this.worker);
  }
}
