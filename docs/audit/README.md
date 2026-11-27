# Audit evidence

Real verification artifacts produced in this environment. No fabricated numbers.

## Accessibility — axe-core (Deque Systems) via Playwright

- `npm run test:e2e` → **14 passed**, including axe-core with no violations.
- See `axe-core.txt`, `a11y.spec.ts.txt`, `tests/e2e/a11y.spec.ts`.
- Includes WCAG contrast checks and production CSP/storage assertions.

## Dependency audit

- `npm audit` → **0 vulnerabilities** (`npm-audit.json`).

## Google Lighthouse

- The Windows blocker is resolved with installed stable Chrome. `scripts/lighthouse.mjs` discovers
  Chrome or honors `CHROME_PATH`, starts/stops Vite preview, and writes `lighthouse.json`.
- `npm run audit:lighthouse` → **Performance 100, Accessibility 100, Best Practices 100, SEO 91**.
- Lab metrics: FCP 0.8 s, LCP 0.8 s, Speed Index 0.8 s, TBT 80 ms, CLS 0.
- SEO remains 91 because the privacy-hardening meta CSP `connect-src 'none'` prevents Lighthouse's
  page-scoped robots fetch. The policy was retained deliberately.
- GitHub Actions has a reproducible Lighthouse job and uploads the JSON report artifact.
