import { useState } from 'react';
import { Copy, Check, ShieldAlert, FileJson, FileText, Table } from 'lucide-react';
import type { WorkspaceViewModel } from '../contracts/index.js';

export function OutputPanel({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [exportNotice, setExportNotice] = useState<string>('');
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

  const notifyExport = (label: string, fn: () => void): void => {
    fn();
    setExportNotice(`Exported ${label}`);
    setTimeout(() => setExportNotice(''), 2500);
  };

  const outputValue = vm.isCsv && vm.sanitizedCsv ? vm.sanitizedCsv : vm.sanitizedOutput;

  return (
    <section
      aria-labelledby="output-heading"
      className="flex h-full flex-col rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="output-heading" className="text-sm font-semibold text-slate-950 dark:text-white">
            Sanitized output
          </h2>
          {vm.isCsv && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              CSV Safe
            </span>
          )}
        </div>
        <span
          className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
          role="status"
          aria-live="polite"
        >
          {copyState === 'copied'
            ? 'Copied!'
            : copyState === 'error'
              ? 'Copy failed — copy manually.'
              : exportNotice}
        </span>
      </div>

      <label htmlFor="sanitized-output" className="sr-only">
        Sanitized output
      </label>
      <textarea
        id="sanitized-output"
        readOnly
        value={outputValue}
        placeholder="Sanitized text or CSV will appear here…"
        className="doc-view mt-2.5 h-44 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/80 p-3 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
      />

      {unredacted > 0 && (
        <p
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <ShieldAlert
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          />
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
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          {copyState === 'copied' ? (
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Copy aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          Copy sanitized
        </button>

        <button
          type="button"
          onClick={() => notifyExport('veil-sanitized.txt', vm.actions.downloadSanitizedTxt)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          Download sanitized TXT
        </button>

        <button
          type="button"
          onClick={() => notifyExport('veil-sanitized.csv', vm.actions.downloadSanitizedCsv)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
            vm.isCsv
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Table aria-hidden="true" className="h-3.5 w-3.5" />
          Download sanitized CSV
        </button>

        <button
          type="button"
          onClick={() => notifyExport('veil-audit.json', vm.actions.downloadAudit)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <FileJson aria-hidden="true" className="h-3.5 w-3.5" />
          Download privacy-safe audit (JSON)
        </button>
      </div>

      {vm.isCsv && (
        <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          CSV export re-serializes structure (quoting/line endings may differ) and applies formula-injection
          safety; those safety changes are counted separately from PII redactions in the audit. Not
          byte-for-byte preserving.
        </p>
      )}
    </section>
  );
}
