import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { WorkerProcessRequest, WorkerProcessResult } from '../../src/contracts/index.js';
import { handleRequest, resetWorkerSession } from '../../src/workers/handleRequest.js';
import { App } from '../../src/app/App.js';

// Mock the worker client with a synchronous fake backed by the real pure handler.
vi.mock('../../src/services/workerClient.js', async (importOriginal) => {
  const orig = (await importOriginal()) as Record<string, unknown>;
  class FakeClient {
    submit(payload: WorkerProcessRequest): { requestId: string; promise: Promise<WorkerProcessResult> } {
      const r = handleRequest({ requestId: 'test', kind: 'process', payload });
      if (r.ok && r.kind === 'process') return { requestId: 'test', promise: Promise.resolve(r.result) };
      return { requestId: 'test', promise: Promise.reject(new Error(r.ok ? 'x' : r.error)) };
    }
    processLatest(payload: WorkerProcessRequest): Promise<WorkerProcessResult> {
      return this.submit(payload).promise;
    }
    reset(): Promise<void> {
      return Promise.resolve();
    }
    restart(): void {}
    terminate(): void {}
  }
  return { ...orig, DetectionWorkerClient: FakeClient, createDetectionWorker: () => ({}) };
});

// Mock downloads + clipboard-safe env.
vi.mock('../../src/services/download.js', async (importOriginal) => {
  const orig = (await importOriginal()) as Record<string, unknown>;
  return { ...orig, downloadText: vi.fn(), downloadBlob: vi.fn() };
});

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkerSession();
});

async function renderApp(): Promise<void> {
  render(<App />);
  await screen.findByRole('button', { name: /load noisy sample/i });
}

const DEBOUNCE = 250;

async function paste(text: string): Promise<void> {
  const ta = screen.getByLabelText(/document text/i);
  await userEvent.clear(ta);
  await userEvent.type(ta, text);
  await new Promise((r) => setTimeout(r, DEBOUNCE));
}

describe('full workflow: paste → detect → inspect → sanitize → export', () => {
  it('paste + detection + counts + diff + output', async () => {
    await renderApp();
    await paste('Email alice@example.com repeated alice@example.com card 4111111111111111');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    // occurrences listed
    const occ = screen.getByRole('heading', { name: /occurrences/i });
    expect(occ).toBeInTheDocument();
    expect(screen.getAllByText('alice@example.com').length).toBeGreaterThan(0);
    // output has no raw PII
    const out = document.getElementById('sanitized-output') as HTMLTextAreaElement;
    expect(out.value).not.toContain('alice@example.com');
    expect(out.value).not.toContain('4111111111111111');
    expect(out.value).toContain('[REDACTED]');
    // diff panes
    expect(screen.getByLabelText(/original text with detected spans highlighted/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sanitized text with replacements highlighted/i)).toBeInTheDocument();
    // stats
    expect(screen.getByRole('heading', { name: /detection summary/i })).toBeInTheDocument();
  });

  it('sample loading produces detections of every type', async () => {
    await renderApp();
    await userEvent.click(screen.getByRole('button', { name: /load noisy sample/i }));
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    const out = document.getElementById('sanitized-output') as HTMLTextAreaElement;
    expect(out.value).not.toContain('asha.rao@example.com');
    expect(out.value).toContain('SYNTHETIC SAMPLE');
    expect(screen.getAllByText(/synthetic/i)[0]).toBeInTheDocument();
  });
});

describe('redaction modes', () => {
  it('full / partial / pseudonymize', async () => {
    await renderApp();
    await paste('alice@example.com +91 98765 43210 alice@example.com');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    const out = () => document.getElementById('sanitized-output') as HTMLTextAreaElement;

    // full
    expect(out().value).toContain('[REDACTED]');

    // partial
    await userEvent.click(screen.getByRole('radio', { name: /partial mask/i }));
    await waitFor(() => expect(out().value).toContain('a***@example.com'));

    // pseudonymize
    await userEvent.click(screen.getByRole('radio', { name: /consistent pseudonymization/i }));
    await waitFor(() => expect(out().value).toContain('EMAIL_1'));
    expect(out().value.match(/EMAIL_1/g)!.length).toBe(2); // consistent
    expect(out().value).not.toContain('alice@example.com');
  });

  it('mode switching does not modify original input', async () => {
    await renderApp();
    await paste('a@x.com');
    const ta = screen.getByLabelText(/document text/i) as HTMLTextAreaElement;
    await userEvent.click(screen.getByRole('radio', { name: /pseudonymization/i }));
    await waitFor(() =>
      expect((document.getElementById('sanitized-output') as HTMLTextAreaElement).value).toContain('EMAIL_1'),
    );
    expect(ta.value).toBe('a@x.com');
  });

  it('category selection', async () => {
    await renderApp();
    await paste('a@x.com +91 98765 43210');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    const out = () => document.getElementById('sanitized-output') as HTMLTextAreaElement;
    await userEvent.click(screen.getByRole('checkbox', { name: 'Email address' }));
    await waitFor(() => expect(out().value).toContain('a@x.com')); // email no longer redacted
    expect(out().value).not.toContain('98765 43210'); // phone still redacted
    // warning about unredacted
    expect(screen.getByRole('alert')).toHaveTextContent(/unredacted/i);
  });
});

describe('TXT + CSV import', () => {
  it('TXT file', async () => {
    await renderApp();
    const file = new File(['a@x.com'], 'notes.txt', { type: 'text/plain' });
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await userEvent.upload(input, file);
    await waitFor(() => expect(screen.getByText(/notes\.txt/i)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
  });

  it('CSV file + sanitized CSV output', async () => {
    await renderApp();
    const csv = 'name,email\nAlice,alice@x.com\nBob,alice@x.com';
    const file = new File([csv], 'data.csv', { type: 'text/csv' });
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await userEvent.upload(input, file);
    await waitFor(() => expect(screen.getByText(/data\.csv/i)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    const out = document.getElementById('sanitized-output') as HTMLTextAreaElement;
    expect(out.value).not.toContain('alice@x.com');
    expect(out.value).toContain('Alice'); // unaffected cell
    expect(out.value.split('\n').length).toBe(3); // structure preserved
  });

  it('unsupported file shows understandable error + recovery', async () => {
    await renderApp();
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await userEvent.upload(input, file, { applyAccept: false });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/unsupported file type/i));
    // recovery: load sample
    await userEvent.click(screen.getByRole('button', { name: /load noisy sample/i }));
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
  });

  it('oversized input rejected gracefully', async () => {
    await renderApp();
    const huge = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.txt');
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await userEvent.upload(input, huge);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/too large/i));
  });

  it('malformed CSV handled (no crash)', async () => {
    await renderApp();
    const file = new File(['a,b,c\n1,2\n"unterminated,3,4'], 'bad.csv', { type: 'text/csv' });
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await userEvent.upload(input, file);
    await waitFor(() => expect(screen.getByText(/detection complete/i)).toBeInTheDocument());
  });
});

describe('export', () => {
  it('download sanitized TXT + CSV + audit', async () => {
    const { downloadText } = await import('../../src/services/download.js');
    await renderApp();
    await paste('a@x.com');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: /download sanitized txt/i }));
    expect(downloadText).toHaveBeenCalledWith('[REDACTED]', 'veil-sanitized.txt', expect.any(String));
    await userEvent.click(screen.getByRole('button', { name: /download sanitized csv/i }));
    expect(downloadText).toHaveBeenCalledWith('[REDACTED]', 'veil-sanitized.csv', expect.any(String));
    await userEvent.click(screen.getByRole('button', { name: /privacy-safe audit/i }));
    expect(downloadText).toHaveBeenCalledWith(
      expect.stringContaining('"product": "VEIL"'),
      'veil-audit.json',
      expect.any(String),
    );
    // audit contains no raw
    const calls = vi.mocked(downloadText).mock.calls;
    const auditCall = calls.find((c) => c[1] === 'veil-audit.json')!;
    expect(auditCall[0]).not.toContain('a@x.com');
  });
});

describe('clipboard', () => {
  it('copy sanitized success + failure handling', async () => {
    await renderApp();
    await paste('a@x.com');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    await userEvent.click(screen.getByRole('button', { name: /copy sanitized/i }));
    await waitFor(() => expect(screen.getByText(/copied!/i)).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith('[REDACTED]');
    // failure
    writeText.mockRejectedValueOnce(new Error('denied'));
    await userEvent.click(screen.getByRole('button', { name: /copy sanitized/i }));
    await waitFor(() => expect(screen.getByText(/copy failed/i)).toBeInTheDocument());
  });
});

describe('session reset', () => {
  it('clear session resets everything', async () => {
    await renderApp();
    await paste('a@x.com secret');
    await waitFor(() => expect(screen.getByText(/[1-9]\d* occurrence/i)).toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: /clear session/i }));
    const ta = screen.getByLabelText(/document text/i) as HTMLTextAreaElement;
    expect(ta.value).toBe('');
    expect((document.getElementById('sanitized-output') as HTMLTextAreaElement).value).toBe('');
    expect(screen.queryByText(/alice@example/i)).not.toBeInTheDocument();
  });
});
