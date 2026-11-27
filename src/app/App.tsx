import { useEffect, useState } from 'react';
import { Lock, Moon, ShieldCheck, Sun, Info, X } from 'lucide-react';
import { Workspace } from '../components/Workspace.js';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function App(): React.JSX.Element {
  // In-memory only: VEIL never persists data to browser storage or cookies.
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = (): void => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only-focusable fixed left-3 top-3 z-50 rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0b101b]/90">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-900 text-white shadow-sm dark:border-slate-700 dark:bg-indigo-600"
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
              >
                <path
                  d="M12 2.5L20 5.75V11.5C20 16.4 16.6 20.5 12 21.75C7.4 20.5 4 16.4 4 11.5V5.75L12 2.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M9 12L11.2 14.2L15.5 9.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-2.5">
                <h1 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">VEIL</h1>
                <span className="hidden text-xs font-medium text-slate-500 dark:text-slate-400 sm:inline">
                  Privacy without compromise
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 sm:hidden">
                Privacy without compromise
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPrivacyOpen((v) => !v)}
              aria-expanded={privacyOpen}
              aria-controls="privacy-architecture-panel"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
            >
              <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">100% Client-Side · Zero Network</span>
              <span className="md:hidden">Local Only</span>
              <Info aria-hidden="true" className="h-3 w-3 opacity-75" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Moon aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {privacyOpen && (
          <div
            id="privacy-architecture-panel"
            className="border-t border-slate-200 bg-slate-50/95 px-4 py-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-300 sm:px-6"
          >
            <div className="mx-auto flex max-w-[1400px] items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Verifiable Local-Only Execution
                  </p>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                    All detection, checksum validation (Luhn &amp; Verhoeff), and redaction run inside a
                    dedicated browser Web Worker. Production builds enforce{' '}
                    <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                      connect-src &apos;none&apos;
                    </code>
                    . Nothing is uploaded, logged, or persisted to browser storage or cookies.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Close privacy details"
                className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6">
        <Workspace />
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60 py-4 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-[#0b101b]/60 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <span>
            VEIL processes everything locally in your browser. Sensitive data is never sent to any server,
            logged, or stored.
          </span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            In-memory session · Web Worker isolated
          </span>
        </div>
      </footer>
    </div>
  );
}
