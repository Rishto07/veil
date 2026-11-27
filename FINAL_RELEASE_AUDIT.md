# VEIL Final Release Audit

## Phase III integrated release audit — authoritative

**Evidence date:** 2026-11-27 (Asia/Calcutta)  
**Integrated base:** main through `ff2ee40315626d2db3faf61a23c3bec0a03b4d3a`, plus the final
hardening changes and regenerated evidence recorded in the release commit that contains this file.  
**Integration inputs:** ATHENA `301002ab2f6e5477905a89b3025fd19980bc262b`; OLYMPUS
`8badf0ea59be7f072c3d020aa9d412b87e788593`; ZEUS
`9be9cc31d88fdc636476879144bfe74d941ccce4`; preserved OpenCode handoff `c57ad1c` and
`d41a1d3`.

### Release decision

**Local integrated candidate: PASS with documented limitations.** The complete local quality,
security, browser, coverage, build, and Lighthouse gates pass. No push or deployment was performed.
The live Firebase checks validate the already-deployed build, not this un-deployed integrated
candidate. Competition success is not guaranteed.

### Reproduced results

| Gate                       | Actual integrated result                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean install              | `npm ci` completed; npm shims required one in-place `npm install --include=dev` repair on this Windows/npm 11 environment; lockfile content remained unchanged |
| TypeScript                 | `npm run typecheck`: PASS                                                                                                                                      |
| ESLint                     | `npm run lint`: PASS                                                                                                                                           |
| Prettier                   | `npm run format:check`: PASS                                                                                                                                   |
| Vitest                     | **16 files, 157 tests passed**                                                                                                                                 |
| Coverage                   | **86.22% statements, 75.49% branches, 81.28% functions, 87.05% lines**                                                                                         |
| Playwright Chromium        | **14 tests passed**; includes axe, CSP, storage, offline, network, XSS, CSV/TXT/audit exports, and keyboard flow                                               |
| Focused accessibility      | **5 tests passed**; axe-core reported zero violations in settled light and dark states                                                                         |
| Dependency audit           | `npm audit --audit-level=high --json`: **0 vulnerabilities** (0 low/moderate/high/critical)                                                                    |
| Production build           | PASS; 2,304 modules transformed                                                                                                                                |
| Lighthouse 13.6.0          | **Performance 100, Accessibility 100, Best Practices 100, SEO 91**                                                                                             |
| Live Firebase verification | **42/42 checks passed** against `https://project-veil-e6119.web.app`; this is deployed-build evidence only                                                     |

Production artifacts from the final local build:

- HTML: 1.35 kB / 0.74 kB gzip
- CSS: 31.23 kB / 6.33 kB gzip
- application JavaScript: 296.45 kB / 90.55 kB gzip
- detection worker: 170.78 kB

Lighthouse lab metrics from `docs/audit/lighthouse.json`: FCP 757 ms, LCP 757 ms, Speed Index
757 ms, Total Blocking Time 0 ms, CLS 0. Scores are lab results from this machine, not production
SLAs. SEO remains 91 because the deliberate `connect-src 'none'` policy prevents Lighthouse's
page-scoped robots fetch.

### Detection benchmark

The integrated ZEUS synthetic benchmark passed all nine assertions. Its aggregate result is
precision **0.9217**, recall **0.9804**, and F1 **0.9501** (TP 200, FP 17, FN 4). Category results:

| Entity      | Precision | Recall |     F1 |
| ----------- | --------: | -----: | -----: |
| Email       |    0.9783 | 0.9574 | 0.9677 |
| Phone       |    0.8667 | 0.9750 | 0.9176 |
| IPv4        |    0.9412 | 1.0000 | 0.9697 |
| IPv6        |    0.9667 | 1.0000 | 0.9831 |
| PAN         |    1.0000 | 1.0000 | 1.0000 |
| Aadhaar     |    0.7778 | 0.9333 | 0.8485 |
| Credit card |    0.8636 | 1.0000 | 0.9268 |

These figures describe the checked-in synthetic corpus, not population-level accuracy. Format-only
Aadhaar candidates remain deliberately `unverified` when Verhoeff fails and can overlap other
numeric identifiers. Credit cards require Luhn and reject repeated-digit candidates; invalid Luhn
candidates are preserved. Phone matching inherits `libphonenumber-js` metadata and ambiguity.

### Seven-category evidence matrix

The official problem statement and official seven competition parameters are absent from the
repository. The categories below are the repository's documented reconstruction and must not be
represented as the unavailable official rubric.

| Reconstructed category                         | Status           | Evidence and boundary                                                                                                                                                                                                                 |
| ---------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Detection and redaction correctness         | **PASS**         | Seven entity types, three modes, Luhn/Verhoeff behavior, pseudonym consistency, UTF-16 offsets, synthetic benchmark, and unit/integration coverage                                                                                    |
| 2. CSV and export fidelity                     | **PASS**         | Quoting, multiline cells, Unicode, duplicate values, row/column preservation, safe filenames, TXT/CSV/audit downloads, and formula-injection defenses                                                                                 |
| 3. Privacy and security                        | **PASS**         | No external transmission, CSP `connect-src 'none'`, inert hostile markup, no sensitive browser storage/cache/IndexedDB/service workers/URL data, privacy-safe audit, 0 dependency vulnerabilities                                     |
| 4. UX and accessibility                        | **PASS**         | ATHENA interface retained; real Chromium inspection; keyboard clear flow; axe zero violations in settled light/dark states; Lighthouse Accessibility 100                                                                              |
| 5. Performance and reliability                 | **PASS**         | Worker isolation, stale-result race regression, deterministic session pseudonyms, pathological-input tests, production build, Lighthouse Performance 100                                                                              |
| 6. Engineering quality                         | **PASS**         | Strict typecheck, lint, formatting, 157 Vitest tests, 14 Playwright tests, measured coverage, reproducible CI and dynamic-port Lighthouse runner                                                                                      |
| 7. Official requirements and release alignment | **NOT VERIFIED** | Repository traceability and prompt evidence are internally consistent, Firebase configuration is valid and live, but the verbatim original problem statement/rubric is unavailable and the integrated candidate has not been deployed |

### Security and privacy findings

Fixed during integration:

1. Preserved OLYMPUS stale-worker-response invalidation and session pseudonym registry behavior.
2. Preserved Aadhaar continuation boundaries and repeated-digit credit-card rejection.
3. Rejected ZEUS long-numeric-document early exits and result caps because they could hide valid
   detections in allowed documents; retained only semantics-preserving fast paths.
4. Corrected XSS tests to distinguish attacker-created elements from trusted ATHENA status icons.
5. Removed a cross-theme CSS override that caused low contrast when the OS preferred dark mode but
   the app explicitly rendered light mode.
6. Replaced the live verifier's unconditional invalid-Luhn pass with an exact credit-card occurrence
   assertion and expanded browser-storage checks.
7. Hardened Lighthouse startup with a dynamically allocated local port and fail-fast preview exit
   handling; the supported installed stable Chrome configuration reproduced successfully.

The tracked-file credential scan found no private keys, API keys, client secrets, or service-account
credentials. `.firebaserc` contains only the non-secret project ID `project-veil-e6119`. Firebase
Hosting serves static assets; document contents remain in the browser and are not uploaded.

### Attribution

- **axe-core** is developed and maintained by **Deque Systems**.
- **libphonenumber-js** is independently maintained and uses locally bundled numbering metadata; it
  is not Google's official library or a Google cloud service.
- **Google Lighthouse** provides the local lab audit.
- **Firebase Hosting** is the deployed Google static-hosting service; the app uses no Analytics,
  cloud document processing, or remote AI.

### Unresolved limitations

- The official problem statement and official seven-category rubric are unavailable; exact official
  alignment is **NOT VERIFIED**.
- The original Phase I prompt is summarized rather than preserved verbatim; the available OLYMPUS
  requests are preserved in `PROMPT_LOG.md`.
- The integrated candidate is not deployed. The 42 live checks apply to the previously deployed
  Firebase build, while the local suite applies to the integrated candidate.
- Synthetic benchmark metrics do not establish real-world false-positive/false-negative rates;
  Aadhaar, phone, and numeric-identifier ambiguity remains documented above.
- Lighthouse metrics vary by hardware/browser/load, and SEO intentionally remains 91.
- No push or deployment was performed; both require explicit user authorization.

---

## Historical OLYMPUS Phase II isolated-worktree report

The remainder is preserved as historical Phase II evidence. Where it differs from the integrated
results above, the Phase III section is authoritative.

**Audit date:** 2026-11-27 (Asia/Calcutta)

**Audited revision:** `671e3f8063d1fef43d04f3fbb01422b6a6b92c9d` plus the uncommitted Phase II changes described here

**Environment:** Windows NT 10.0.26200.0; Node 26.5.1; npm 11.17.0; Lighthouse 13.6.0; Playwright Chromium

**Method:** every pre-existing result was treated as unverified and rerun from a clean `npm ci`.

## Phase III handoff addendum

This report records verification in the isolated OLYMPUS worktree based on `671e3f8`, before
ATHENA's UI commit `301002a` was integrated. During Phase III, the user reported that Firebase
Hosting is deployed as project `project-veil-e6119` at
`https://project-veil-e6119.web.app`. That deployment context supersedes the Phase II assumption
that no deployment existed, but it was not produced by this worktree and is not evidence that the
OLYMPUS patch and ATHENA UI have been integrated together. Final production verification must be
performed by POSEIDON after integration. This branch intentionally does not modify `.firebaserc` or
`firebase.json`; the authoritative main/release Firebase configuration must win.

## Executive result

The application builds and its final automated verification gates pass. Phase II found and fixed
four substantive correctness/reliability defects: stale worker results after clearing input,
request-to-request pseudonym instability, partial Aadhaar matches inside longer invalid card
candidates, and repeated-digit Luhn false positives. It also corrected technology attribution,
added missing coverage infrastructure, strengthened adversarial browser/export/security tests,
fixed dark-mode contrast, and replaced the non-portable Lighthouse command.

This is not a claim of guaranteed competition success. The official problem statement and the
official seven evaluation parameters are absent from the repository, so official-rubric alignment
cannot be independently verified.

## Reproduced verification

| Gate             | Actual outcome                                                                     |
| ---------------- | ---------------------------------------------------------------------------------- |
| Clean install    | `npm ci`: 400 packages initially installed from lock; succeeded                    |
| Type checking    | `npm run typecheck`: PASS                                                          |
| ESLint           | `npm run lint`: PASS after adding Node globals for the Lighthouse runner           |
| Prettier         | Initial FAIL in 88 files; repository normalized; final `format:check`: PASS        |
| Vitest           | 14 files, **134 tests passed**                                                     |
| Coverage         | **86.20% statements**, **73.57% branches**, **87.79% functions**, **86.56% lines** |
| Playwright       | **14 tests passed** in 12.0 s on real Chromium                                     |
| axe-core         | No violations on initial and loaded-sample states                                  |
| Production build | PASS; 2,304 modules transformed                                                    |
| Dependency audit | `npm audit`: **0 vulnerabilities** across 443 reported dependencies                |
| Lighthouse       | Performance **100**, Accessibility **100**, Best Practices **100**, SEO **91**     |

Final production artifacts:

- application JavaScript: 272.60 kB / 85.64 kB gzip
- detection worker: 170.60 kB
- CSS: 14.12 kB / 3.62 kB gzip
- HTML: 1.35 kB / 0.74 kB gzip

Lighthouse lab metrics: FCP 0.8 s, LCP 0.8 s, Speed Index 0.8 s, TBT 80 ms, CLS 0. The raw report
is `docs/audit/lighthouse.json`. These are local lab results, not production guarantees.

## Seven-category evidence matrix

The category names below are an evidence-oriented reconstruction from the repository's requirement
sections. They are **not represented as the unavailable official rubric**.

| Inferred evaluation category                   | Status           | Evidence and boundary                                                                                                                                                                                                              |
| ---------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Functional detection and redaction          | **PASS**         | Seven entity types, three modes, real diff/counts, sample, TXT/CSV flows; 134 Vitest and 14 browser tests pass.                                                                                                                    |
| 2. Accuracy and data integrity                 | **PASS**         | Luhn/Verhoeff validation, invalid-candidate adversarial cases, stable pseudonyms, UTF-16 offsets, CSV row/cell preservation, sanitized download bytes verified. Pattern detection remains heuristic.                               |
| 3. Privacy and security                        | **PASS**         | No external requests or secret-bearing request data; no local/session/IndexedDB/cache/cookie/SW/URL persistence; CSP; inert XSS payloads; formula guards; audit excludes raw PII; npm audit 0.                                     |
| 4. UX and accessibility                        | **PASS**         | Real browser inspection, keyboard flow, recovery states, axe no violations, Lighthouse Accessibility 100 after contrast correction.                                                                                                |
| 5. Performance and reliability                 | **PASS**         | Worker/debounce architecture, deferred race test, input cap, production build, Lighthouse Performance 100; scores are environment-specific.                                                                                        |
| 6. Engineering quality and verification        | **PASS**         | Strict typecheck, ESLint, Prettier, 86.20% statement coverage, CI quality/E2E/Lighthouse jobs, locked dependencies. No coverage threshold is enforced.                                                                             |
| 7. Requirements, documentation, and deployment | **NOT VERIFIED** | Documentation is corrected and Phase II prompt is preserved, but the original verbatim prompt and official rubric are missing. Firebase config is static-safe but `.firebaserc` is a placeholder and deployment was not attempted. |

## Adversarial coverage added

- **Detection accuracy / invalid Luhn:** grouped invalid cards cannot be partially emitted as
  Aadhaar; repeated-digit candidates are rejected even when the mathematical Luhn checksum passes.
- **Pseudonym consistency:** identities retain their assigned pseudonyms across worker requests and
  reset only on explicit session reset.
- **Worker races:** a deferred old worker result cannot restore output after the input is cleared.
- **CSV and export:** formula triggers are exercised through the full parse/sanitize/serialize path;
  logical rows, columns, commas, safe numbers, and unaffected cells are asserted.
- **Download correctness:** TXT, CSV, and audit files are read back in Chromium and checked for
  expected sanitized content and absence of raw PII.
- **XSS:** hostile image/SVG event-handler payloads remain literal text in jsdom and Chromium.
- **Storage:** localStorage, sessionStorage, cookies, IndexedDB, Cache Storage, service-worker
  registrations, and the URL are checked after processing secrets.
- **Network:** request observation covers initial assets and processing; a unique secret is asserted
  absent from URLs, headers, and request bodies.

## Security findings

Resolved:

1. Empty input did not invalidate an in-flight application sequence, allowing a stale result to
   repopulate cleared output.
2. The worker cleared its pseudonym registry on every request, contradicting session-stability
   claims and renumbering existing identities.
3. Aadhaar's trailing boundary accepted the first 12 digits of a longer separator-form numeric
   candidate.
4. Repeated digits such as all-zero card candidates passed Luhn and were emitted as cards.
5. Existing XSS, storage, network, and download tests asserted less than the documentation claimed.
6. The production meta CSP included `frame-ancestors`, which browsers ignore in meta policies and
   reported as a console warning. The directive remains correctly configured as a Firebase HTTP
   header.

No critical or high npm advisory was reported. This is not a penetration test, and JavaScript does
not provide secure memory erasure.

## Technology attribution

- **axe-core** is developed and maintained by **Deque Systems**.
- **libphonenumber-js** is an independently maintained JavaScript implementation using locally
  bundled numbering metadata. It is not Google's official library and is not a Google cloud service.
- **Google Lighthouse** is used locally for performance/accessibility auditing.
- **Google Firebase Hosting** is an optional static hosting target; the app uses no Firebase runtime
  SDK, analytics, database, AI, or document upload.

## Lighthouse and Firebase outcomes

The Windows Lighthouse blocker was resolved legitimately by setting `CHROME_PATH` to the installed
stable Chrome executable. `scripts/lighthouse.mjs` now starts/stops the local preview and runs the
checked-in Lighthouse dependency; GitHub Actions repeats the audit and uploads the JSON report.

SEO is 91 because `connect-src 'none'` causes Lighthouse's page-scoped robots fetch to fail. The
stronger privacy policy was retained deliberately.

In the isolated Phase II worktree, `firebase.json` parsed successfully, served `dist/`, rewrote SPA
routes to `/index.html`, and defined CSP, `nosniff`, referrer, and permissions headers. This
worktree did not deploy or upload document content. Phase III supplied the production project and
URL above; their successful deployment is user-provided context, not integrated-production evidence
from this branch.

## Remaining limitations

- Official problem statement and official seven-category rubric are missing; the traceability map
  cannot prove equivalence to them.
- The original Phase I prompt is summarized but not preserved verbatim; Phase II is preserved.
- Regex/metadata-based PII detection can produce false positives and false negatives and is not a
  substitute for domain-specific review.
- CSV output preserves logical structure, not byte-for-byte formatting, delimiter choice, BOM, or
  original line endings.
- Client-side JavaScript cannot guarantee secure memory erasure.
- Lighthouse metrics vary by hardware, browser, and load; SEO intentionally remains below 100.
- The deployed Firebase site predates OLYMPUS integration. Re-run the complete gates and inspect
  live response headers after POSEIDON integrates this commit with ATHENA's UI.
