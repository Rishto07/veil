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

**Google Lighthouse 13.6.0:** reproduced on Windows using installed stable Chrome through
`CHROME_PATH`. Final local result: **Performance 100, Accessibility 100, Best Practices 100,
SEO 91**; FCP 0.8 s, LCP 0.8 s, Speed Index 0.8 s, TBT 80 ms, CLS 0. See
`docs/audit/lighthouse.json`. Scores are environment-specific, not guarantees.

## Production build (this environment)

```
dist/assets/index-*.js            272.60 kB (85.64 kB gzip)
dist/assets/detection.worker-*.js 170.60 kB
dist/assets/index-*.css            14.12 kB (3.62 kB gzip)
dist/index.html                     1.35 kB (0.74 kB gzip)
```

## Honesty

No guaranteed scores; no fabricated benchmarks. Numbers above are actual build output from
`npm run build`. Re-run to verify. Not claimed production-ready without evidence.
