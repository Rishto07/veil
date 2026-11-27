import { ENTITY_TYPES, ENTITY_TYPE_LABELS, type EntityType } from '../contracts/index.js';

export function CategorySelector({
  selected,
  onToggle,
}: {
  selected: EntityType[];
  onToggle: (c: EntityType) => void;
}): React.JSX.Element {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Categories to redact</legend>
      <div className="mt-2 grid grid-cols-1 gap-1.5">
        {ENTITY_TYPES.map((t) => (
          <label key={t} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.includes(t)} onChange={() => onToggle(t)} />
            <span>{ENTITY_TYPE_LABELS[t]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
