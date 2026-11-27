import { useVeilWorkspace } from '../hooks/useVeilWorkspace.js';
import { InputPanel } from './InputPanel.js';
import { ModeSelector } from './ModeSelector.js';
import { CategorySelector } from './CategorySelector.js';
import { OutputPanel } from './OutputPanel.js';
import { DiffView } from './DiffView.js';
import { StatsPanel } from './StatsPanel.js';
import { OccurrenceList } from './OccurrenceList.js';
import { ProcessingStatus } from './ProcessingStatus.js';

export function Workspace(): React.JSX.Element {
  const vm = useVeilWorkspace();

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="controls-heading"
        className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 id="controls-heading" className="sr-only">
          Document and redaction controls
        </h2>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <InputPanel vm={vm} />
          <div className="space-y-4">
            <ModeSelector mode={vm.redactionMode} onChange={vm.actions.setRedactionMode} />
            <CategorySelector selected={vm.selectedCategories} onToggle={vm.actions.toggleCategory} />
            <button
              type="button"
              onClick={vm.actions.clearSession}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Clear session
            </button>
          </div>
        </div>
      </section>

      <ProcessingStatus vm={vm} />

      <StatsPanel vm={vm} />

      <DiffView vm={vm} />

      <OutputPanel vm={vm} />

      <OccurrenceList vm={vm} />
    </div>
  );
}
