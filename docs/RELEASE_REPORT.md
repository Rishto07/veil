# VEIL Release Report

**Evidence-based. No fabricated results.** Deployment + verification performed in this environment.

## Deployment

**Deployed on Google Firebase Hosting.**

- **Project ID:** `project-veil-e6119`
- **Production URL:** **https://project-veil-e6119.web.app**
- Deployed with authenticated Firebase CLI (`firebase deploy --only hosting`); **static-only**; no document content to any server.

## Live production verification (independent, real browser automation)

`node scripts/verify-live.mjs` → real **Playwright Chromium + axe-core** against the live URL.
Full transcript: `docs/audit/live-production.txt`. All checks **PASS**:

- HTTP 200.
- **CSP** header + meta `connect-src 'none'`, `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `frame-ancestors 'none'` (HTTP header), no `frame-ancestors` meta; `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, HSTS.
- **Every mandatory feature:** paste; every PII type detection; Luhn invalid rejected; sample; counts; live diff; **all three redaction modes**; consistent pseudonymization; mode switching preserves original; category selection; occurrence inspection; **TXT + CSV + privacy-safe audit downloads**; CSV structure + cell PII; **no sensitive data in storage/URL/caches/IndexedDB/service workers**; **no external requests**; **no console errors**; **offline processing**; **axe-core no violations**; clear session.

## Local quality checks (actual recorded results)

```
npm run typecheck → clean (strict TS)
npm run lint      → clean (ESLint)
npm test          → 157 passed (16 files)   [Vitest unit+integration+security]
npm run test:e2e  → 14 passed               [Playwright + axe-core]
npm run build     → production build succeeds (+ injected CSP)
npm audit         → 0 vulnerabilities
```

Google Lighthouse reproduced (`docs/audit/lighthouse.json`, `scripts/lighthouse.mjs`): accessibility 1.0, performance 1.0, best-practices 1.0 (environment-specific, not guarantees).

## Attribution

- **axe-core is developed by Deque Systems** (not Google). Playwright + axe-core used for accessibility.
- **Google Lighthouse** (Google) for perf/a11y. **Google libphonenumber ecosystem** (`libphonenumber-js`, local; not cloud; not necessarily Google-published JS port of Google's `libphonenumber`). **Firebase Hosting** (Google) static-only. **No Firebase Analytics / cloud processing / AI.** Tailwind/Lucide/Papa Parse/Vitest/React/TypeScript/Vite/ESLint/Prettier not Google.
- No claim axe-core is Google-origin.

## Firebase hygiene

No authentication credentials, service-account keys, `.firebase/` caches, `firebase-debug.log`, `.firebaserc.backup`, or obsolete placeholder Firebase configuration backups are committed. `.gitignore` excludes `.firebase/`, `.firebaserc.backup`, `firebase-debug.log`, `*serviceAccount*.json`, `*-firebase-adminsdk-*.json`. `.claude/`, `.worktrees/`, `dist`, `test-results` excluded. `.firebaserc` holds only non-secret project id. Credentials are provided at deploy time (`firebase login`/ADC), never committed.

## Privacy

100% client-side; `connect-src 'none'`; no external transmission; no persistence of sensitive data; no analytics/telemetry; no remote fonts/scripts; clear-session; **no secure-memory-erasure claim**. See `PRIVACY.md` / `SECURITY.md`.

## Known limitations

Detection not guaranteed-complete; sanitized CSV re-serialized (not byte-for-byte) + formula-injection safe-export; Lighthouse scores environment-specific; no guaranteed victory / unproven production-readiness beyond evidence above. See `REQUIREMENTS_TRACEABILITY.md`, `TESTING.md`, `PERFORMANCE.md`.
