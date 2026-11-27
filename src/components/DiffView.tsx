import { useCallback, useMemo, useRef } from 'react';
import type { DetectionOccurrence, DiffSegment, WorkspaceViewModel } from '../contracts/index.js';

function renderOriginal(text: string, occurrences: DetectionOccurrence[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  const sorted = [...occurrences].sort((a, b) => a.start - b.start || a.end - b.end);
  sorted.forEach((o, i) => {
    if (o.start > cursor) {
      nodes.push(<span key={`t-${i}`}>{text.slice(cursor, o.start)}</span>);
    }
    nodes.push(
      <mark key={`o-${o.id}`} className="occ" data-type={o.type} title={`${o.type} (${o.validationStatus})`}>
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
      <mark key={`a-${i}`} className="added" title="replacement">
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

export function DiffView({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);

  const originalNodes = useMemo(() => renderOriginal(vm.input, vm.occurrences), [vm.input, vm.occurrences]);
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

  return (
    <section
      aria-labelledby="diff-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between">
        <h2 id="diff-heading" className="text-sm font-semibold">
          Live diff
        </h2>
        <span className="text-xs text-slate-500">original ↔ sanitized · synchronized scroll</span>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">Original</h3>
          <div
            ref={leftRef}
            onScroll={() => onScroll('left')}
            className="doc-view max-h-72 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-800 dark:bg-slate-950"
            tabIndex={0}
            role="region"
            aria-label="Original text with detected spans highlighted"
          >
            {originalNodes.length ? originalNodes : <span className="text-slate-500">No input.</span>}
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">Sanitized</h3>
          <div
            ref={rightRef}
            onScroll={() => onScroll('right')}
            className="doc-view max-h-72 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-800 dark:bg-slate-950"
            tabIndex={0}
            role="region"
            aria-label="Sanitized text with replacements highlighted"
          >
            {sanitizedNodes.length ? sanitizedNodes : <span className="text-slate-500">No output.</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
