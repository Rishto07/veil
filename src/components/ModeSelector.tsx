import type { RedactionMode } from '../contracts/index.js';

const MODES: { value: RedactionMode; label: string; hint: string; example: string }[] = [
  {
    value: 'full_mask',
    label: 'Full Mask',
    hint: 'Replace with [REDACTED]',
    example: '[REDACTED]',
  },
  {
    value: 'partial_mask',
    label: 'Partial Mask',
    hint: 'Keep documented context (e.g. last 4)',
    example: 'a***@x.com',
  },
  {
    value: 'pseudonymize',
    label: 'Consistent Pseudonymization',
    hint: 'Stable placeholders (EMAIL_1…)',
    example: 'EMAIL_1',
  },
];

export function ModeSelector({
  mode,
  onChange,
}: {
  mode: RedactionMode;
  onChange: (m: RedactionMode) => void;
}): React.JSX.Element {
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
        Redaction mode
      </legend>
      <div className="mt-2 space-y-1.5">
        {MODES.map((m) => {
          const active = mode === m.value;
          return (
            <label
              key={m.value}
              className={`flex cursor-pointer items-start justify-between gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                active
                  ? 'border-indigo-500 bg-indigo-50/70 text-slate-950 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="redaction-mode"
                  value={m.value}
                  checked={active}
                  onChange={() => onChange(m.value)}
                  className="mt-1 h-3.5 w-3.5 accent-indigo-600 dark:accent-indigo-400"
                />
                <span>
                  <span className="block text-[13px] font-medium leading-tight">{m.label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-400">
                    {m.hint}
                  </span>
                </span>
              </span>
              <code
                aria-hidden="true"
                className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] ${
                  active
                    ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/70 dark:text-indigo-200'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {m.example}
              </code>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
