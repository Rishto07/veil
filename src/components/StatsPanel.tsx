import { ENTITY_TYPES, ENTITY_TYPE_LABELS, type WorkspaceViewModel } from '../contracts/index.js';

export function StatsPanel({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  return (
    <section
      aria-labelledby="stats-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 id="stats-heading" className="text-sm font-semibold">
        Detection summary
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        {vm.totalOccurrences} total occurrences · {vm.totalUnique} unique · {vm.totalRedacted} redacted
        {vm.totalOccurrences > vm.totalRedacted
          ? ` · ${vm.totalOccurrences - vm.totalRedacted} intentionally unredacted`
          : ''}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Per-category counts: total, unique, redacted</caption>
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th scope="col" className="py-1 pr-3">
                Category
              </th>
              <th scope="col" className="py-1 pr-3">
                Total
              </th>
              <th scope="col" className="py-1 pr-3">
                Unique
              </th>
              <th scope="col" className="py-1 pr-3">
                Redacted
              </th>
              <th scope="col" className="py-1">
                Selected
              </th>
            </tr>
          </thead>
          <tbody>
            {ENTITY_TYPES.map((t) => (
              <tr key={t} className="border-t border-slate-100 dark:border-slate-800">
                <th scope="row" className="py-1 pr-3 text-left font-normal">
                  {ENTITY_TYPE_LABELS[t]}
                </th>
                <td className="py-1 pr-3 tabular-nums">{vm.countsByType[t] ?? 0}</td>
                <td className="py-1 pr-3 tabular-nums">{vm.uniqueCountsByType[t] ?? 0}</td>
                <td className="py-1 pr-3 tabular-nums">{vm.redactedCountsByType[t] ?? 0}</td>
                <td className="py-1">{vm.selectedCategories.includes(t) ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
