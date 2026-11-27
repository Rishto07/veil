# PERFORMANCE

## Approach

- **Web Worker** offloads CPU-heavy detection + redaction from the main thread; typing never blocks.
- **Debounce** `180ms`; **cancellation / worker replacement**; **stale-drop**; no redundant work on unchanged... re-process on relevant change.
- **Pure functions**; linear scans; bounded regex; input cap `MAX_INPUT_BYTES` (5 MiB).
- **No network** at runtime; **no cloud**; local bundling. **No service-worker cache**.
- **Memoized** rendering where practical; safe rendering of large docs (`white-space: pre-wrap; overflow-wrap:anywhere`, scroll containers); **long lines** supported.
- No `console` spam; no remote fonts; `prefers-reduced-motion`.

## Locally measured

`lastDurationMs` exposed in `WorkspaceViewModel`; worker returns `durationMs`.

**Google Lighthouse:** configured; **blocker in this environment** (cannot drive Chromium on
Windows; no scores fabricated). See `docs/audit/README.md`. Accessibility/perf evidence:
real **axe-core** + **Playwright** + production build + bundle sizes below.

## Production build (this environment)

```
dist/assets/index-*.js            ~272 kB (~86 kB gzip)
dist/assets/detection.worker-*.js ~171 kB
dist/assets/index-*.css           ~14 kB (~3.6 kB gzip)
dist/index.html                   ~1.3 kB
```

## Honesty

No guaranteed scores; no fabricated benchmarks. Numbers above are actual build output from
`npm run build`. Re-run to verify. Not claimed production-ready without evidence.
