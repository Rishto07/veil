import { useCallback, useMemo, useRef } from 'react';
import { ArrowLeftRight, ShieldCheck } from 'lucide-react';
import {
  ENTITY_TYPE_LABELS,
  type DetectionOccurrence,
  type DiffSegment,
  type EntityType,
  type WorkspaceViewModel,
} from '../contracts/index.js';

function renderOriginal(
  text: string,
  occurrences: DetectionOccurrence[],
  selectedCategories: Set<EntityType>,
  excludedIds: Set<string>,
  activeOccurrenceId: string | null,
  onSelectOccurrence?: (id: string) => void,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  const sorted = [...occurrences].sort((a, b) => a.start - b.start || a.end - b.end);
  sorted.forEach((o, i) => {
    if (o.start > cursor) {
      nodes.push(<span key={`t-${i}`}>{text.slice(cursor, o.start)}</span>);
    }
    const isRedacted = selectedCategories.has(o.type) && !excludedIds.has(o.id);
    const isActive = activeOccurrenceId === o.id;
    const classes = ['occ', !isRedacted ? 'occ-excluded' : '', isActive ? 'occ-active' : '']
      .filter(Boolean)
      .join(' ');

    nodes.push(
      <mark
        key={`o-${o.id}`}
        className={classes}
        data-type={o.type}
        title={`${ENTITY_TYPE_LABELS[o.type]} · ${o.validationStatus} · ${o.confidence} confidence${
          !isRedacted ? ' (unredacted)' : ''
        }`}
        onClick={onSelectOccurrence ? () => onSelectOccurrence(o.id) : undefined}
        style={onSelectOccurrence ? { cursor: 'pointer' } : undefined}
      >
        {text.slice(o.start, o.end)}
      </mark>,
    );
    cursor = o.end;
  });
  if (cursor < text.length) {
    nodes.push(<span key="tail">{text.slice(cursor)}</span>);
  }
  return nodes;
}

function renderSanitized(sanitized: string, added: DiffSegment[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  const sorted = added
    .filter((s) => s.outputStart !== undefined && s.outputEnd !== undefined)
    .sort((a, b) => (a.outputStart ?? 0) - (b.outputStart ?? 0));
  sorted.forEach((seg, i) => {
    const start = seg.outputStart ?? 0;
    const end = seg.outputEnd ?? start;
    if (start > cursor) {
      nodes.push(<span key={`t-${i}`}>{sanitized.slice(cursor, start)}</span>);
    }
    nodes.push(
      <mark key={`a-${i}`} className="added" title="Sanitized replacement">
        {sanitized.slice(start, end)}
      </mark>,
    );
    cursor = end;
  });
  if (cursor < sanitized.length) {
    nodes.push(<span key="tail">{sanitized.slice(cursor)}</span>);
  }
  return nodes;
}

const MODE_LABELS: Record<WorkspaceViewModel['redactionMode'], string> = {
  full_mask: 'Full Mask',
  partial_mask: 'Partial Mask',
  pseudonymize: 'Pseudonymized',
};

export function DiffView({
  vm,
  activeOccurrenceId = null,
  onSelectOccurrence,
}: {
  vm: WorkspaceViewModel;
  activeOccurrenceId?: string | null;
  onSelectOccurrence?: (id: string) => void;
}): React.JSX.Element {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);

  const selectedSet = useMemo(() => new Set(vm.selectedCategories), [vm.selectedCategories]);
  const excludedSet = useMemo(() => new Set(vm.excludedOccurrenceIds), [vm.excludedOccurrenceIds]);

  const originalNodes = useMemo(
    () =>
      renderOriginal(
        vm.input,
        vm.occurrences,
        selectedSet,
        excludedSet,
        activeOccurrenceId,
        onSelectOccurrence,
      ),
    [vm.input, vm.occurrences, selectedSet, excludedSet, activeOccurrenceId, onSelectOccurrence],
  );

  const addedSegments = useMemo(() => vm.diffSegments.filter((s) => s.kind === 'added'), [vm.diffSegments]);
  const sanitizedNodes = useMemo(
    () => renderSanitized(vm.sanitizedOutput, addedSegments),
    [vm.sanitizedOutput, addedSegments],
  );

  const onScroll = useCallback((source: 'left' | 'right') => {
    if (syncing.current) return;
    syncing.current = true;
    const from = source === 'left' ? leftRef.current : rightRef.current;
    const to = source === 'left' ? rightRef.current : leftRef.current;
    if (from && to) {
      to.scrollTop = from.scrollTop;
      to.scrollLeft = from.scrollLeft;
    }
    syncing.current = false;
  }, []);

  const hasInput = vm.input.length > 0;

  return (
    <section
      aria-labelledby="diff-heading"
      className="rounded-xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <h2 id="diff-heading" className="text-sm font-semibold text-slate-950 dark:text-white">
            Live diff
          </h2>
          {hasInput && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {MODE_LABELS[vm.redactionMode]}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ArrowLeftRight aria-hidden="true" className="h-3.5 w-3.5" />
          original ↔ sanitized · synchronized scroll
        </span>
      </div>

      <div className="grid divide-y divide-slate-200/80 dark:divide-slate-800 md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800/80 dark:bg-slate-950/40">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Original
            </h3>
            <span className="tabular-nums text-[11px] font-medium text-slate-600 dark:text-slate-400">
              {vm.totalOccurrences} detected
            </span>
          </div>
          <div
            ref={leftRef}
            onScroll={() => onScroll('left')}
            className={`doc-view overflow-auto p-4 font-mono text-[13px] leading-relaxed ${
              hasInput ? 'h-80 sm:h-96' : 'min-h-[120px]'
            } bg-white dark:bg-[#0b101b]`}
            tabIndex={0}
            role="region"
            aria-label="Original text with detected spans highlighted"
          >
            {originalNodes.length ? (
              originalNodes
            ) : (
              <div className="flex h-full items-center justify-center text-center font-sans text-xs text-slate-500 dark:text-slate-400">
                Paste text, drop a file, or click{' '}
                <strong className="mx-1 font-medium">Load noisy sample</strong> to inspect detections
                side-by-side.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800/80 dark:bg-slate-950/40">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Sanitized
            </h3>
            <span className="inline-flex items-center gap-1 tabular-nums text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
              {vm.totalRedacted} redacted
            </span>
          </div>
          <div
            ref={rightRef}
            onScroll={() => onScroll('right')}
            className={`doc-view overflow-auto p-4 font-mono text-[13px] leading-relaxed ${
              hasInput ? 'h-80 sm:h-96' : 'min-h-[120px]'
            } bg-slate-50/40 dark:bg-[#090d16]`}
            tabIndex={0}
            role="region"
            aria-label="Sanitized text with replacements highlighted"
          >
            {sanitizedNodes.length ? (
              sanitizedNodes
            ) : (
              <div className="flex h-full items-center justify-center text-center font-sans text-xs text-slate-500 dark:text-slate-400">
                Sanitized output preview will appear here in real time.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
