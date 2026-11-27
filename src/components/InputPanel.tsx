import { useId, useRef, useState } from 'react';
import { Upload, FileText, Sparkles } from 'lucide-react';
import type { WorkspaceViewModel } from '../contracts/index.js';
import { SAMPLE_LABEL } from '../assets/sample.js';
import { formatBytes, SUPPORTED_EXTENSIONS, MAX_INPUT_BYTES } from '../services/fileIngestion.js';

export function InputPanel({ vm }: { vm: WorkspaceViewModel }): React.JSX.Element {
  const inputId = useId();
  const fileId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const onDrop = (e: React.DragEvent): void => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) vm.actions.ingestFile(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          Document text <span className="text-slate-500">(paste or edit; processed locally)</span>
        </label>
        <button
          type="button"
          onClick={vm.actions.loadSample}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
          Load noisy sample
        </button>
      </div>

      <textarea
        id={inputId}
        value={vm.input}
        onChange={(e) => vm.actions.setInput(e.target.value)}
        spellCheck={false}
        placeholder={`Paste text or CSV here. Or drop a ${SUPPORTED_EXTENSIONS.join(' / ')} file.\n\n${SAMPLE_LABEL}`}
        className="doc-view h-56 w-full resize-y rounded-md border border-slate-300 bg-white p-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
        aria-describedby={`${fileId}-help`}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`rounded-md border-2 border-dashed p-4 text-center text-sm transition-colors ${
          dragOver ? 'border-sky-500 bg-sky-50 dark:bg-sky-950' : 'border-slate-300 dark:border-slate-700'
        }`}
      >
        <Upload aria-hidden="true" className="mx-auto mb-1 h-5 w-5 text-slate-500" />
        <label
          htmlFor={fileId}
          className="cursor-pointer font-medium text-sky-700 underline dark:text-sky-400"
        >
          Choose a {SUPPORTED_EXTENSIONS.join(' or ')} file
        </label>{' '}
        or drop it here.
        <input
          id={fileId}
          ref={fileInputRef}
          type="file"
          accept={SUPPORTED_EXTENSIONS.join(',')}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) vm.actions.ingestFile(file);
            e.target.value = '';
          }}
        />
        <p id={`${fileId}-help`} className="mt-1 text-xs text-slate-500">
          Max {formatBytes(MAX_INPUT_BYTES)}. Nothing is uploaded.
        </p>
      </div>

      {vm.fileMetadata && (
        <p className="flex items-center gap-1 text-xs text-slate-500" role="status">
          <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          <span>
            {vm.fileMetadata.name} · {formatBytes(vm.fileMetadata.size)} ·{' '}
            {vm.fileMetadata.kind.toUpperCase()}
          </span>
        </p>
      )}
    </div>
  );
}
