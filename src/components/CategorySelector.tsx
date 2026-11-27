import { ENTITY_TYPES, ENTITY_TYPE_LABELS, type EntityType } from '../contracts/index.js';

const CATEGORY_DOT_CLASS: Record<EntityType, string> = {
  email: 'bg-sky-500',
  phone: 'bg-blue-600',
  ipv4: 'bg-emerald-600',
  ipv6: 'bg-teal-600',
  pan: 'bg-pink-600',
  aadhaar: 'bg-purple-600',
  credit_card: 'bg-red-600',
};

export function CategorySelector({
  selected,
  onToggle,
  onSelectAll,
  countsByType,
}: {
  selected: EntityType[];
  onToggle: (c: EntityType) => void;
  onSelectAll?: (categories: EntityType[]) => void;
  countsByType?: Record<EntityType, number>;
}): React.JSX.Element {
  const allSelected = selected.length === ENTITY_TYPES.length;

  return (
    <fieldset>
      <div className="flex items-center justify-between gap-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Categories to redact
        </legend>
        {onSelectAll && (
          <button
            type="button"
            onClick={() => onSelectAll(allSelected ? [] : [...ENTITY_TYPES])}
            className="text-[11px] font-medium text-indigo-700 hover:underline dark:text-indigo-300"
          >
            {allSelected ? 'Clear all' : 'Select all'}
          </button>
        )}
      </div>

      <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
        {ENTITY_TYPES.map((t) => {
          const checked = selected.includes(t);
          const count = countsByType?.[t] ?? 0;
          return (
            <div
              key={t}
              className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                checked
                  ? 'border-slate-200 bg-white text-slate-900 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100'
                  : 'border-transparent bg-slate-100/70 text-slate-600 hover:bg-slate-100 dark:bg-slate-900/40 dark:text-slate-400 dark:hover:bg-slate-800/50'
              }`}
            >
              <label className="flex flex-1 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(t)}
                  className="h-3.5 w-3.5 rounded accent-indigo-600 dark:accent-indigo-400"
                />
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[t]}`}
                />
                <span className="font-medium">{ENTITY_TYPE_LABELS[t]}</span>
              </label>
              {countsByType && (
                <span
                  aria-hidden="true"
                  className={`tabular-nums rounded px-1.5 py-0.5 font-mono text-[11px] ${
                    count > 0
                      ? 'bg-slate-100 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                      : 'text-slate-500 dark:text-slate-500'
                  }`}
                >
                  {count}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
