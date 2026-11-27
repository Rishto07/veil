import type { WorkspaceViewModel } from '../contracts/index.js';

export function ProcessingStatus({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const { processingState, error, actions } = vm;
  return (
    <div>
      {/* Polite, not excessive: announce final state, not every keystroke. */}
      <p className="text-sm text-slate-500" role="status" aria-live="polite" aria-atomic="true">
        {processingState === 'processing' && 'Processing…'}
        {processingState === 'success' &&
          `Detection complete. ${vm.totalOccurrences} occurrence${vm.totalOccurrences === 1 ? '' : 's'}, ${vm.totalRedacted} redacted.`}
        {processingState === 'idle' && 'Ready.'}
        {processingState === 'error' && 'Processing error.'}
      </p>
      {processingState === 'error' && (
        <div
          role="alert"
          className="mt-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          <p className="font-medium">Something went wrong</p>
          <p className="mt-0.5">{error ?? 'Unknown error.'}</p>
          <button
            type="button"
            onClick={actions.retry}
            className="mt-2 rounded-md border border-red-400 px-2 py-1 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
