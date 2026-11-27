import {
  ENTITY_TYPES,
  ENTITY_TYPE_LABELS,
  type EntityType,
  type WorkspaceViewModel,
} from '../contracts/index.js';

const CATEGORY_DOT_CLASS: Record<EntityType, string> = {
  email: 'bg-sky-500',
  phone: 'bg-blue-600',
  ipv4: 'bg-emerald-600',
  ipv6: 'bg-teal-600',
  pan: 'bg-pink-600',
  aadhaar: 'bg-purple-600',
  credit_card: 'bg-red-600',
};

export function StatsPanel({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const unredacted = vm.totalOccurrences - vm.totalRedacted;

  return (
    <section
      aria-labelledby="stats-heading"
      className="flex h-full flex-col rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="stats-heading" className="text-sm font-semibold text-slate-950 dark:text-white">
          Detection summary
        </h2>
        <span className="text-xs text-slate-600 dark:text-slate-400">
          {vm.totalOccurrences} total · {vm.totalUnique} unique · {vm.totalRedacted} redacted
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Occurrences</div>
          <div className="mt-0.5 tabular-nums text-lg font-semibold text-slate-950 dark:text-white">
            {vm.totalOccurrences}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Unique IDs</div>
          <div className="mt-0.5 tabular-nums text-lg font-semibold text-slate-950 dark:text-white">
            {vm.totalUnique}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            {unredacted > 0 ? 'Unredacted' : 'Redacted'}
          </div>
          <div
            className={`mt-0.5 tabular-nums text-lg font-semibold ${
              unredacted > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {unredacted > 0 ? unredacted : vm.totalRedacted}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-xs">
          <caption className="sr-only">Per-category counts: total, unique, redacted</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th scope="col" className="pb-2 pr-3">
                Category
              </th>
              <th scope="col" className="pb-2 pr-3 text-right">
                Total
              </th>
              <th scope="col" className="pb-2 pr-3 text-right">
                Unique
              </th>
              <th scope="col" className="pb-2 pr-3 text-right">
                Redacted
              </th>
              <th scope="col" className="pb-2 text-right">
                Active
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {ENTITY_TYPES.map((t) => {
              const total = vm.countsByType[t] ?? 0;
              const unique = vm.uniqueCountsByType[t] ?? 0;
              const redacted = vm.redactedCountsByType[t] ?? 0;
              const isSelected = vm.selectedCategories.includes(t);
              return (
                <tr key={t} className={total === 0 ? 'text-slate-500 dark:text-slate-400' : ''}>
                  <th
                    scope="row"
                    className="py-2 pr-3 text-left font-medium text-slate-800 dark:text-slate-200"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[t]}`}
                      />
                      <span>{ENTITY_TYPE_LABELS[t]}</span>
                    </span>
                  </th>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">{total}</td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">{unique}</td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums">{redacted}</td>
                  <td className="py-2 text-right">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${
                        isSelected
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {isSelected ? 'yes' : 'no'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
