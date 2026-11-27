import { useState } from 'react';
import { Trash2 } from 'lucide-react';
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
  const [activeOccurrenceId, setActiveOccurrenceId] = useState<string | null>(null);

  const handleClear = (): void => {
    setActiveOccurrenceId(null);
    vm.actions.clearSession();
  };

  return (
    <div className="space-y-5">
      <section
        aria-labelledby="controls-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
      >
        <h2 id="controls-heading" className="sr-only">
          Document and redaction controls
        </h2>
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <InputPanel vm={vm} />
          <div className="flex flex-col justify-between gap-4 border-t border-slate-200/80 pt-4 dark:border-slate-800 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <div className="space-y-4">
              <ModeSelector mode={vm.redactionMode} onChange={vm.actions.setRedactionMode} />
              <CategorySelector
                selected={vm.selectedCategories}
                onToggle={vm.actions.toggleCategory}
                onSelectAll={vm.actions.setSelectedCategories}
                countsByType={vm.countsByType}
              />
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Clear session
            </button>
          </div>
        </div>
      </section>

      <ProcessingStatus vm={vm} />

      <DiffView
        vm={vm}
        activeOccurrenceId={activeOccurrenceId}
        onSelectOccurrence={(id) => setActiveOccurrenceId((prev) => (prev === id ? null : id))}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StatsPanel vm={vm} />
        </div>
        <div className="lg:col-span-7">
          <OutputPanel vm={vm} />
        </div>
      </div>

      <OccurrenceList
        vm={vm}
        activeOccurrenceId={activeOccurrenceId}
        onSelectOccurrence={(id) => setActiveOccurrenceId((prev) => (prev === id ? null : id))}
      />
    </div>
  );
}
