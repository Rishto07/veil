import { useId, useRef, useState } from 'react';
import { Upload, FileText, Sparkles, FileSpreadsheet } from 'lucide-react';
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
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label htmlFor={inputId} className="text-sm font-semibold text-slate-900 dark:text-white">
            Document text{' '}
            <span className="font-normal text-slate-600 dark:text-slate-400">
              (paste or edit; processed locally)
            </span>
          </label>
        </div>
        <button
          type="button"
          onClick={vm.actions.loadSample}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            vm.input === ''
              ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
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
        placeholder={`Paste text, logs, or CSV here — or drop a ${SUPPORTED_EXTENSIONS.join(' / ')} file below.\n\nDetects emails, phone numbers, IPv4/IPv6, Indian PAN, Aadhaar (Verhoeff), and credit cards (Luhn).\n\n${SAMPLE_LABEL}`}
        className="doc-view h-40 w-full resize-y rounded-lg border border-slate-300 bg-slate-50/70 p-3 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
        aria-describedby={`${fileId}-help`}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-between gap-2 rounded-lg border border-dashed px-4 py-3 text-xs transition-colors sm:flex-row ${
          dragOver
            ? 'border-indigo-500 bg-indigo-50/80 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100'
            : 'border-slate-300 bg-slate-50/60 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <Upload aria-hidden="true" className="h-4 w-4" />
          </div>
          <div>
            <p className="text-slate-700 dark:text-slate-200">
              <label
                htmlFor={fileId}
                className="cursor-pointer font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Choose a {SUPPORTED_EXTENSIONS.join(' or ')} file
              </label>{' '}
              or drop it here
            </p>
            <p id={`${fileId}-help`} className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Max {formatBytes(MAX_INPUT_BYTES)} · Read locally in memory, never uploaded
            </p>
          </div>
        </div>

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

        {vm.fileMetadata && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {vm.fileMetadata.kind === 'csv' ? (
              <FileSpreadsheet
                aria-hidden="true"
                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              />
            ) : (
              <FileText aria-hidden="true" className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            )}
            <span className="max-w-[180px] truncate">{vm.fileMetadata.name}</span>
            <span className="text-slate-400">·</span>
            <span className="tabular-nums text-slate-500 dark:text-slate-400">
              {formatBytes(vm.fileMetadata.size)}
            </span>
            <span className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {vm.fileMetadata.kind}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
