import { Workspace } from '../components/Workspace.js';

export function App(): React.JSX.Element {
  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only-focusable fixed left-2 top-2 z-50 rounded bg-sky-600 px-3 py-2 text-white"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">VEIL</h1>
            <p className="text-sm text-slate-500 dark:text-slate-500">Privacy without compromise.</p>
          </div>
          <p className="hidden text-xs text-slate-500 dark:text-slate-500 sm:block">
            Browser-native · 100% client-side · no data leaves your device
          </p>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-6">
        <Workspace />
      </main>
      <footer className="mx-auto max-w-7xl px-4 py-6 text-xs text-slate-500 dark:text-slate-500">
        VEIL processes everything locally in your browser. Sensitive data is never sent to any server, logged,
        or stored.
      </footer>
    </div>
  );
}
