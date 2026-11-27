import type { RedactionMode } from '../contracts/index.js';

const MODES: { value: RedactionMode; label: string; hint: string }[] = [
  { value: 'full_mask', label: 'Full Mask', hint: 'Replace with [REDACTED]' },
  { value: 'partial_mask', label: 'Partial Mask', hint: 'Keep documented context (e.g. last 4)' },
  { value: 'pseudonymize', label: 'Consistent Pseudonymization', hint: 'Stable placeholders (EMAIL_1…)' },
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
      <legend className="text-sm font-medium">Redaction mode</legend>
      <div className="mt-2 space-y-1.5">
        {MODES.map((m) => (
          <label key={m.value} className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="radio"
              name="redaction-mode"
              value={m.value}
              checked={mode === m.value}
              onChange={() => onChange(m.value)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">{m.label}</span>
              <span className="block text-xs text-slate-500">{m.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
