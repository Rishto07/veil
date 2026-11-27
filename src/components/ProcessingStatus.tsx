import { AlertCircle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import type { WorkspaceViewModel } from '../contracts/index.js';

export function ProcessingStatus({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const { processingState, error, actions, lastDurationMs } = vm;

  return (
    <div>
      {/* Polite, not excessive: announce final state, not every keystroke. */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-3.5 py-2 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
          {processingState === 'processing' && (
            <>
              <Loader2
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400"
              />
              <span>Processing…</span>
            </>
          )}
          {processingState === 'success' && (
            <>
              <CheckCircle2
                aria-hidden="true"
                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              />
              <span>
                Detection complete. {vm.totalOccurrences} occurrence{vm.totalOccurrences === 1 ? '' : 's'},{' '}
                {vm.totalRedacted} redacted.
              </span>
            </>
          )}
          {processingState === 'idle' && (
            <>
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500" />
              <span>Ready.</span>
            </>
          )}
          {processingState === 'error' && (
            <>
              <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
              <span className="text-red-700 dark:text-red-300">Processing error.</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          {vm.input.length > 0 && (
            <span className="tabular-nums">{vm.input.length.toLocaleString()} chars</span>
          )}
          {lastDurationMs !== null && processingState === 'success' && (
            <span className="tabular-nums font-mono">{Math.max(1, Math.round(lastDurationMs))} ms local</span>
          )}
        </div>
      </div>

      {processingState === 'error' && (
        <div
          role="alert"
          className="mt-2.5 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
            />
            <div>
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-0.5 text-xs text-red-800 dark:text-red-300">{error ?? 'Unknown error.'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={actions.retry}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-400 bg-white px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100 dark:border-red-700 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
