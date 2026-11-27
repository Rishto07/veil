import { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle } from 'lucide-react';
import { ENTITY_TYPE_LABELS, type EntityType, type WorkspaceViewModel } from '../contracts/index.js';

export function OccurrenceList({
  vm,
  activeOccurrenceId = null,
  onSelectOccurrence,
}: {
  vm: WorkspaceViewModel;
  activeOccurrenceId?: string | null;
  onSelectOccurrence?: (id: string) => void;
}): React.JSX.Element {
  const [filterType, setFilterType] = useState<EntityType | 'all'>('all');
  const excluded = new Set(vm.excludedOccurrenceIds);
  const selectedCategories = useMemo(() => new Set(vm.selectedCategories), [vm.selectedCategories]);

  const presentTypes = useMemo(() => {
    const seen = new Set<EntityType>();
    vm.occurrences.forEach((o) => seen.add(o.type));
    return Array.from(seen);
  }, [vm.occurrences]);

  const filtered = useMemo(
    () => (filterType === 'all' ? vm.occurrences : vm.occurrences.filter((o) => o.type === filterType)),
    [vm.occurrences, filterType],
  );

  return (
    <section
      aria-labelledby="occ-heading"
      className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="occ-heading" className="text-sm font-semibold text-slate-950 dark:text-white">
            Occurrences{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">({vm.occurrences.length})</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Validation confidence inspector. Uncheck to exclude an individual occurrence from redaction
            (false-positive review).
          </p>
        </div>

        {presentTypes.length > 1 && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter occurrences by category">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                filterType === 'all'
                  ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              All ({vm.occurrences.length})
            </button>
            {presentTypes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  filterType === t
                    ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {ENTITY_TYPE_LABELS[t]} ({vm.countsByType[t] ?? 0})
              </button>
            ))}
          </div>
        )}
      </div>

      {vm.occurrences.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
          No sensitive entities detected.
        </p>
      ) : (
        <ul className="mt-3 max-h-80 space-y-1.5 overflow-auto pr-1">
          {filtered.map((o) => {
            const isExcluded = excluded.has(o.id);
            const categoryActive = selectedCategories.has(o.type);
            const isActive = activeOccurrenceId === o.id;
            return (
              <li
                key={o.id}
                onClick={onSelectOccurrence ? () => onSelectOccurrence(o.id) : undefined}
                className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                  isActive
                    ? 'border-indigo-400 bg-indigo-50/50 dark:border-indigo-500/70 dark:bg-indigo-950/30'
                    : 'border-slate-200/80 bg-slate-50/40 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={!isExcluded}
                  onChange={() => vm.actions.toggleOccurrence(o.id)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Redact ${ENTITY_TYPE_LABELS[o.type]} occurrence at offset ${o.start}`}
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-indigo-600 dark:accent-indigo-400"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {ENTITY_TYPE_LABELS[o.type]}
                    </span>
                    <code className="break-all rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                      {o.value}
                    </code>
                    {o.validationStatus === 'valid' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                        valid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <HelpCircle aria-hidden="true" className="h-3 w-3" />
                        {o.validationStatus}
                      </span>
                    )}
                    {isExcluded && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        excluded
                      </span>
                    )}
                    {!isExcluded && !categoryActive && (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        category off
                      </span>
                    )}
                  </div>
                  <span className="mt-1 block font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    offset {o.start}–{o.end} · confidence {o.confidence} · rule {o.ruleId}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
