# REQUIREMENTS TRACEABILITY

Maps the requirements summarized by the original implementation → implementation files → tests →
verification. The official problem statement and seven-parameter competition rubric are not
present in this repository, so equivalence to the official source is **NOT VERIFIED**. Within this
document, "Verified" means the stated repository behavior was reproduced in this environment, not
that the missing official rubric was satisfied. See `FINAL_RELEASE_AUDIT.md` for dated evidence.

**Mandatory release-blocking (Section 1)** — all implemented + tested:

| Req                                           | Implementation                                            | Tests                                        | Status   |
| --------------------------------------------- | --------------------------------------------------------- | -------------------------------------------- | -------- |
| Detect + highlight **emails**                 | `src/core/detectors/email.ts`, `DiffView`                 | `detect.test.ts`, integration, e2e           | Verified |
| Detect + highlight **phone**                  | `src/core/detectors/phone.ts` (`libphonenumber-js`)       | `detect.test.ts`, `normalization.test.ts`    | Verified |
| Detect + highlight **IPv4**                   | `src/core/detectors/ipv4.ts`, `normalization/ipv4.ts`     | `detect.test.ts`, `normalization.test.ts`    | Verified |
| Detect + highlight **IPv6**                   | `src/core/detectors/ipv6.ts`, `normalization/ipv6.ts`     | `detect.test.ts`, `normalization.test.ts`    | Verified |
| Detect + highlight **Indian PAN**             | `src/core/detectors/pan.ts`                               | `detect.test.ts`                             | Verified |
| Detect + highlight **Aadhaar**                | `src/core/detectors/aadhaar.ts`, `validators/verhoeff.ts` | `detect.test.ts`, `verhoeff.test.ts`         | Verified |
| Detect + highlight **credit card**            | `src/core/detectors/creditCard.ts`                        | `detect.test.ts`                             | Verified |
| **Luhn validation** (prevent false positives) | `src/core/validators/luhn.ts`                             | `luhn.test.ts`, invalid-candidate tests, e2e | Verified |
| **Full Mask** `[REDACTED]`                    | `redact.ts` FULL_MASK                                     | `redact.test.ts`, integration, e2e           | Verified |
| **Partial Mask**                              | `redaction/partialMask.ts` (documented)                   | `redact.test.ts`                             | Verified |
| **Consistent Pseudonymization**               | `redaction/pseudonyms.ts`, `redact.ts`                    | `redact.test.ts`, csv, e2e                   | Verified |
| **Live side-by-side diff**                    | `components/DiffView.tsx`, `diffSegments`                 | `redact.test.ts`, integration, e2e           | Verified |
| **Entity detection counts**                   | `detect.ts`, `StatsPanel.tsx`                             | `detect.test.ts`, integration, e2e           | Verified |
| **One-click sanitized file download**         | `services/download.ts`, `OutputPanel.tsx`                 | integration, e2e                             | Verified |
| **One-click noisy sample loader**             | `src/assets/sample.ts`, `InputPanel.tsx`                  | integration, e2e                             | Verified |
| **Prompt log**                                | `PROMPT_LOG.md`                                           | —                                            | Present  |

---

## Section 3 — shared contracts (canonical types)

`EntityType`, `DetectionOccurrence`, `DetectionResult`, `RedactionMode`, `RedactionOptions`,
`RedactionResult`, `AuditSummary`, `DiffSegment`, `DocumentState`, `WorkerRequest`,
`WorkerResponse`, `ApplicationActions`, `WorkspaceViewModel` — all in `src/contracts/index.ts`.
`EntityType` = email/phone/ipv4/ipv6/pan/aadhaar/credit_card. `DetectionOccurrence` includes
stable id, type, start, end, original value, normalized identity, validation status,
confidence category, rule id. **UTF-16 code-unit offsets, inclusive-start/exclusive-end**;
`slice(source,start,end)===value`. Public engine fns **`detect`, `redact`, `resetSession`**
(`src/core/index.ts`). UI contract `docs/UI_CONTRACT.md`; engine `docs/ENGINE_API.md`.
Contracts tested + published. _(Aliases `ProcessingState`, etc. exported.)_

**UI contract fields** (`WorkspaceViewModel`): current input, sanitized output, occurrences,
counts, unique counts, redacted counts, selected mode, processing state, selected categories,
file metadata, error, diff segments, audit, actions. `ApplicationActions` complete.

## Section 5 — privacy architecture

All client-side; never transmit raw/upload/entities/normalized/pseudonyms/sanitized; no
backend/cloud-AI/cloud-DB; no analytics/telemetry/tracking/remote-error-reporting/external
logging/session-recording; no remote fonts; no third-party runtime scripts. Not stored in
localStorage/sessionStorage/IndexedDB/cookies/SW caches/URLs/query/history/console.
Temporary in-memory. **No secure-memory-erasure claim.** **Clear-session** resets state +
terminates/resets worker + clears mappings + revokes object URLs. Restrictive production
**CSP**, `connect-src 'none'`. Local assets; offline-after-load. `PRIVACY.md`/`SECURITY.md`.
Tests: `tests/security/*`, `tests/e2e/a11y.spec.ts`. _Verified._

## Section 6 — architecture

Modular; presentation vs logic; typed transitions; no cycles; minimal stable API; explicit
success/failure/cancellation. `ARCHITECTURE.md`. _Verified._

## Section 7 — ingestion

Direct paste; editable; TXT; CSV; drag-and-drop; sample. File APIs. Extension + practical
content validation; not MIME-only. UTF-8; **BOM**; **CRLF+LF**; empty; unsupported; documented
`MAX_INPUT_BYTES` (5 MiB); prevents UI freeze; file name/size/status; never uploaded.
`src/services/fileIngestion.ts`. _Verified._

## Section 8 — CSV

Papa Parse. Quoted fields, escaped quotes, embedded commas, multiline cells, empty cells,
Unicode, UTF-8 BOM, headers, irregular + clear errors. PII in cells. **Pseudonym consistency
across rows/columns.** Logical structure + unaffected cells preserved. **No numeric→number.**
**Formula-injection safe-export** + documented policy. Export-safety vs PII separate in audit.
Not byte-for-byte. `src/services/csv.ts`, `src/core/csvMask.ts`. _Verified._

## Section 9 — real-time

Responsive live detection; **Web Worker**; request ids vs stale; debounce; cancellation /
worker replacement; immediate feedback; non-blocking; pseudonym state; worker-failure
graceful; no silent fabricated results. `src/workers/*`, `services/workerClient.ts`,
`hooks/useVeilWorkspace.ts`. _Verified._

## Section 10 — redaction

Full Mask `[REDACTED]`; Partial Mask category-specific documented; Consistent Pseudonymization
identical placeholders for repeated normalized; category selection; **individual occurrence
selection**; correct counts; excluded indicated; **warn on export with unredacted**; deterministic;
mode switching never modifies original. `redact.ts`, `OccurrenceList`, `OutputPanel`. _Verified._

## Section 11 — diff

Actual source→output; synchronized original/sanitized; preserved source + replacement ranges;
highlight detected + replacement spans; no raw-as-HTML; readable whitespace/line breaks; long
lines + large docs; per-category + unique + redacted counts; stats from real state. `DiffView`,
`redact.ts`. _Verified._

## Section 12 — export

One-click sanitized TXT + CSV; Blob + object URL; revoked; descriptive safe filenames; no PII
in generated filenames; copy sanitized; clipboard failure; optional privacy-safe JSON audit;
audit excludes raw/normalized/input/mappings; downloaded content matches sanitized policy.
`services/download.ts`, `services/audit.ts`. _Verified._

## Section 13 — Google technology

Client-side mandate preserved. `libphonenumber-js` is an independently maintained package using
locally bundled numbering metadata, not Google's official library or a cloud service. **axe-core**
is developed and maintained by Deque Systems. **Google Lighthouse** and **Firebase Hosting** are
the Google technologies in scope. Local assets; **no remote fonts**; no third-party scripts.
**Firebase Hosting** is deployed as static-only hosting (`firebase.json`) with no Analytics,
cloud processing, or AI; it receives no document content.
`docs/DEPLOYMENT.md`. Exact technologies + why in `README`.

## Section 14 — sample

Synthetic, clearly labeled; no real PII. Multiple + repeated emails; Indian + international
phones; IPv4 + IPv6; PAN; **Verhoeff-valid** Aadhaar; **public test cards** + invalid
candidates; dates + harmless numbers; repeated identities; ordinary prose. `src/assets/sample.ts`.

## Section 15 — innovation (implemented, not prioritized over mandatory)

Validation confidence inspector (`OccurrenceList`); false-positive review (occurrence
exclusion); individual occurrence selection; privacy-safe audit; **offline usability**
(no runtime network; local); processing performance metrics (`lastDurationMs`, `durationMs`);
custom categories via selected categories.

## Section 16 — a11y/UX

Canonical contract. Every visible control verified. Keyboard; focus; labels; screen-reader
announcements (polite, not excessive); responsive; understandable errors + recovery.
**axe-core no violations** + Playwright keyboard. _Verified._

## Section 17 — testing

Integration full workflow. Tests listed `TESTING.md`. Paste, sample, TXT, CSV, worker,
stale, modes, pseudonym, counts, diff, export, clipboard, reset, malformed, oversized,
recovery. **Typecheck + ESLint + unit + integration + security + e2e + build + audit.**
Actual results `TESTING.md`, `docs/audit/`. No disabled tests; no fabricated coverage.

## Section 18 — docs

README, ARCHITECTURE, SECURITY, PRIVACY, TESTING, PERFORMANCE, PROMPT_LOG,
REQUIREMENTS_TRACEABILITY, LICENSE, docs/ENGINE_API.md, docs/UI_CONTRACT.md,
docs/agent-worktrees.md, docs/DEPLOYMENT.md, docs/audit/. README covers problem, solution,
architecture, install, usage, formats, privacy, limitations, Google, tests. CI
`.github/workflows/ci.yml` real checks.

## Section 19/20 — integration & order

Order followed (inspect→init→contracts→worktrees→state→ingest→worker→CSV→export→engine→UI→
tests→fix→harden→docs→build→deploy-readiness→report). Buildable at each step; baseline
committed; nothing mocked in final; ownership respected; worktrees prepared; no destructive git.

## Section 21 — Definition of Done

All mandatory implemented; runs locally; all 3 modes; pseudonym consistency verified; Luhn
verified; TXT+CSV exports; accurate diff+counts; no external transmission; prompt log;
production build succeeds; actual test results recorded; known limitations documented; repo
ready for authorized submission. **No perfect score / guaranteed victory / unproven
production-readiness claimed.** See final report.

## Deployment evidence (this task)

**Deployed Firebase Hosting project-veil-e6119, https://project-veil-e6119.web.app; live browser-automation verification docs/audit/live-production.txt, docs/RELEASE_REPORT.md. axe-core = Deque Systems. No credentials/caches committed.**
