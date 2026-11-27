import { ENTITY_TYPE_LABELS, type WorkspaceViewModel } from '../contracts/index.js';

export function OccurrenceList({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const excluded = new Set(vm.excludedOccurrenceIds);
  return (
    <section
      aria-labelledby="occ-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 id="occ-heading" className="text-sm font-semibold">
        Occurrences <span className="text-slate-500">({vm.occurrences.length})</span>
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Validation confidence inspector. Uncheck to exclude an individual occurrence from redaction
        (false-positive review).
      </p>
      {vm.occurrences.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">No sensitive entities detected.</p>
      ) : (
        <ul className="mt-2 max-h-72 space-y-1 overflow-auto">
          {vm.occurrences.map((o) => (
            <li
              key={o.id}
              className="flex items-start gap-2 rounded border border-slate-100 p-2 text-xs dark:border-slate-800"
            >
              <input
                type="checkbox"
                checked={!excluded.has(o.id)}
                onChange={() => vm.actions.toggleOccurrence(o.id)}
                aria-label={`Redact ${ENTITY_TYPE_LABELS[o.type]} occurrence at offset ${o.start}`}
                className="mt-0.5"
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{ENTITY_TYPE_LABELS[o.type]}</span>{' '}
                <span className="font-mono break-all">{o.value}</span>
                <span className="mt-0.5 block text-slate-500">
                  offset {o.start}–{o.end} · {o.validationStatus} · confidence {o.confidence} · rule{' '}
                  {o.ruleId}
                  {excluded.has(o.id) ? ' · excluded' : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
