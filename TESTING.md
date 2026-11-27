# TESTING

## Commands

```sh
npm run typecheck        # strict TypeScript (tsc -b)
npm run lint             # ESLint flat config
npm run format:check     # Prettier
npm test                 # Vitest: unit + integration + security
npm run test:unit
npm run test:integration
npm run test:security
npm run test:e2e         # Playwright + @axe-core/playwright
npm run test:a11y
npm run coverage         # Vitest v8 coverage
npm run build            # production build
npm run audit            # npm audit --audit-level=high
npm run check            # typecheck + lint + format + Vitest + build
```

CI: `.github/workflows/ci.yml`. No tests are disabled; coverage uses `@vitest/coverage-v8`.

## Layers

- **Unit (Vitest + jsdom):** Luhn, Verhoeff, normalization (email/phone E.164/IPv4/IPv6
  RFC5952/PAN/Aadhaar/card), each detector, offsets (incl. UTF-16 surrogate pairs), CSV
  masking, counts/unique, stable ids; redaction modes, partial-mask policy, pseudonym
  consistency + normalization grouping, category + occurrence exclusion, determinism,
  no-input-mutation, **actual diff** offsets, privacy-safe audit, session reset; `handleRequest`;
  `DetectionWorkerClient` (**stale-drop, cancel, failure, reset, restart** with fake worker);
  CSV (Papa Parse matrix, BOM/CRLF/Unicode/irregular, no numeric conversion, **formula-
  injection**, structure preservation, **PII in cells + pseudonym consistency across cells**);
  file ingestion (extension-not-MIME, BOM, CRLF, empty, unsupported, **oversized**, size);
  reducer transitions.
- **Integration (@testing-library + real `handleRequest` behind a fake worker; mocked
  downloads/clipboard):** paste+detection, sample, TXT, CSV, worker path, modes, pseudonym
  consistency, category selection + unredacted warning, entity counts, diff rendering, export
  TXT/CSV/audit (no raw in audit, safe filenames), clipboard success+failure, **session
  reset**, **malformed CSV**, **unsupported**, **oversized**, **error recovery**, original
  unmodified.
- **Security (tests/security):** **no external transmission** (fetch/XHR/beacon), **no
  localStorage/sessionStorage/cookie**, **no PII in console**, **privacy-safe audit**, no
  `dangerouslySetInnerHTML`, formula injection, object-URL track/revoke, CSP + no remote
  (storage/scripts/fonts) via e2e.
- **E2E (Playwright Chromium + axe-core):** real browser **worker**, paste, sample, modes,
  CSV, TXT/CSV/audit downloads, keyboard, clear session, **no external requests**, **no
  console errors**, **no storage**, **CSP**, **no remote fonts/scripts**, **axe no violations**.

## Actual recorded results (this environment)

See bottom. Re-run to regenerate.

```
$ npm test        → Test Files 14 passed (14); Tests 134 passed (134)
$ npm run test:e2e→ 14 passed (Playwright Chromium; incl. axe-core no violations)
$ npm run coverage→ 86.20% statements; 73.57% branches; 87.79% functions; 86.56% lines
$ npm run typecheck→ clean
$ npm run lint    → clean
$ npm run format:check→ clean after repository-wide Prettier normalization
$ npm run build   → production build succeeds
$ npm audit       → found 0 vulnerabilities
```

Worker-stale-response handling is tested at `DetectionWorkerClient` level and with a deferred
application-level race test that clears input before the old worker response resolves.

## Fixtures

`tests/fixtures/` synthetic CSV (quoted, escaped, embedded comma, multiline, empty, Unicode,
BOM-style, header, irregular, formula-injection) + unicode. Sample `src/assets/sample.ts`
synthetic, clearly labeled; no real PII. Public **test** card numbers only (e.g. 4111111111111111)

- invalid candidates.
