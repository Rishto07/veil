import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkerProcessRequest, WorkerProcessResult } from '../../src/contracts/index.js';
import { handleRequest } from '../../src/workers/handleRequest.js';
import { App } from '../../src/app/App.js';

const controls = vi.hoisted(() => ({
  pending: [] as Array<{
    payload: unknown;
    resolve: (value: unknown) => void;
    reject: (reason: unknown) => void;
  }>,
}));

vi.mock('../../src/services/workerClient.js', async (importOriginal) => {
  const original = (await importOriginal()) as Record<string, unknown>;
  class DeferredClient {
    submit(payload: unknown) {
      let resolve!: (value: unknown) => void;
      let reject!: (reason: unknown) => void;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      controls.pending.push({ payload, resolve, reject });
      return { requestId: String(controls.pending.length), promise };
    }
    reset(): Promise<void> {
      return Promise.resolve();
    }
    restart(): void {}
    terminate(): void {}
  }
  return { ...original, DetectionWorkerClient: DeferredClient };
});

describe('worker result ordering', () => {
  beforeEach(() => {
    controls.pending.length = 0;
  });

  it('does not restore a stale result after the input is cleared', async () => {
    render(<App />);
    const input = await screen.findByLabelText(/document text/i);
    await userEvent.type(input, 'secret a@x.com');
    await waitFor(() => expect(controls.pending).toHaveLength(1), { timeout: 2000 });

    await userEvent.clear(input);
    const pending = controls.pending[0]!;
    const response = handleRequest({
      requestId: 'deferred',
      kind: 'process',
      payload: pending.payload as WorkerProcessRequest,
    });
    if (!response.ok || response.kind !== 'process') throw new Error('processing failed');
    await act(async () => pending.resolve(response.result as WorkerProcessResult));

    expect(input).toHaveValue('');
    expect(document.getElementById('sanitized-output')).toHaveValue('');
    expect(screen.queryByText('a@x.com')).not.toBeInTheDocument();
  });
});
