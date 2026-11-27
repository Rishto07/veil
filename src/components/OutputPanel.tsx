import { useState } from 'react';
import { Copy, Check, ShieldAlert, FileJson, FileText, Table } from 'lucide-react';
import type { WorkspaceViewModel } from '../contracts/index.js';

export function OutputPanel({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const unredacted = vm.totalOccurrences - vm.totalRedacted;

  const onCopy = async (): Promise<void> => {
    try {
      await vm.actions.copySanitized();
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    setTimeout(() => setCopyState('idle'), 2500);
  };

  return (
    <section
      aria-labelledby="output-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between">
        <h2 id="output-heading" className="text-sm font-semibold">
          Sanitized output
        </h2>
        <span className="text-xs text-slate-500" role="status" aria-live="polite">
          {copyState === 'copied' ? 'Copied!' : copyState === 'error' ? 'Copy failed — copy manually.' : ''}
        </span>
      </div>

      <label htmlFor="sanitized-output" className="sr-only">
        Sanitized output
      </label>
      <textarea
        id="sanitized-output"
        readOnly
        value={vm.isCsv && vm.sanitizedCsv ? vm.sanitizedCsv : vm.sanitizedOutput}
        className="doc-view mt-2 h-48 w-full resize-y rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
      />

      {unredacted > 0 && (
        <p
          role="alert"
          className="mt-2 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>{unredacted}</strong> detected entit{unredacted === 1 ? 'y is' : 'ies are'} intentionally
            unredacted (unchecked category or excluded occurrence). Exported content will retain{' '}
            {unredacted === 1 ? 'it' : 'them'}.
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void onCopy()}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {copyState === 'copied' ? (
            <Check aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Copy aria-hidden="true" className="h-4 w-4" />
          )}
          Copy sanitized
        </button>
        <button
          type="button"
          onClick={vm.actions.downloadSanitizedTxt}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <FileText aria-hidden="true" className="h-4 w-4" />
          Download sanitized TXT
        </button>
        <button
          type="button"
          onClick={vm.actions.downloadSanitizedCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <Table aria-hidden="true" className="h-4 w-4" />
          Download sanitized CSV
        </button>
        <button
          type="button"
          onClick={vm.actions.downloadAudit}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <FileJson aria-hidden="true" className="h-4 w-4" />
          Download privacy-safe audit (JSON)
        </button>
      </div>

      {vm.isCsv && (
        <p className="mt-2 text-xs text-slate-500">
          CSV export re-serializes structure (quoting/line endings may differ) and applies formula-injection
          safety; those safety changes are counted separately from PII redactions in the audit. Not
          byte-for-byte preserving.
        </p>
      )}
    </section>
  );
}
