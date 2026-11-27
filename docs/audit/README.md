# Audit evidence

Real verification artifacts produced in this environment. No fabricated numbers.

## Accessibility — axe-core (Deque Systems) via Playwright

- `npx playwright test tests/e2e/a11y.spec.ts` → **4 passed, no axe violations**.
- See `axe-core.txt`, `a11y.spec.ts.txt`, `tests/e2e/a11y.spec.ts`.
- Includes WCAG contrast checks and production CSP/storage assertions.

## Dependency audit

- `npm audit` → **0 vulnerabilities** (`npm-audit.json`).

## Google Lighthouse

- `lighthouse` is added as a devDependency; CI/docs provide a `npm run audit:lighthouse`-style invocation.
- **Blocker in this environment:** Lighthouse could not drive the bundled Chromium on Windows ("Chrome prevented page load with an interstitial / server not responding"), even though the preview server returns HTTP 200 and Playwright's Chromium runs the app cleanly. No Lighthouse scores are fabricated.
- On a machine with a system Chrome/Chromium, run:
  ```sh
  npm run build && npx vite preview --port 4173 --host 127.0.0.1 &
  CHROME_PATH=$(which google-chrome) npx lighthouse http://127.0.0.1:4173 --output=json --output-path=docs/audit/lighthouse.json
  ```
- Accessibility/performance evidence here instead comes from real axe-core + Playwright runs (above) and production build output.


