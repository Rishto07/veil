# ARCHITECTURE

## Principles

- **Privacy first.** 100% client-side. No network. No persistence of sensitive data. No cloud.
- **Pure core, thin shell.** Business logic in `src/core/` (pure, no React, no I/O); presentation in `src/components/`; orchestration in `src/app/` + `src/hooks/`; services in `src/services/`; worker boundary in `src/workers/`.
- **Contracts are source of truth.** `src/contracts/`; no circular deps; minimal stable public API.
- **Typed state transitions.** `workspaceReducer` + `WorkspaceAction`; `DocumentState`.
- **Explicit async states.** `ProcessingState = idle|processing|success|error`; cancellation; stale-drop; no fabricated results.

## Layers

```
src/contracts/    canonical types + ApplicationActions + WorkspaceViewModel + Worker protocol
src/core/         pure engine (no I/O, no network)
  detectors/      email, phone(libphonenumber-js), ipv4, ipv6, pan, aadhaar, creditCard
  validators/     luhn, verhoeff
  normalization/  email, phone(E.164), ipv4, ipv6(RFC5952), pan, aadhaar, card
  redaction/      redact, partialMask, PseudonymRegistry
  csvMask.ts      CSV cell-boundary masking (preserves offsets; prevents cross-cell matching)
  detect.ts       multi-stage detection + overlap arbitration
  index.ts        public API: detect, redact, resetSession
src/workers/      detection.worker (self wiring) + handleRequest (pure, testable)
src/services/     workerClient, csv(PapaParse + safe-export), download, fileIngestion, audit
src/app/          App, workspaceReducer/state
src/hooks/        useVeilWorkspace (debounced pipeline, stale guard, session reset)
src/components/   presentation only (accessible)
src/styles/       Tailwind + a11y
src/assets/       synthetic sample
```

## Data flow

```
User input / file (memory) ──▶ size/ext validation ──▶ source text (memory)
   ──▶ [debounce] ──▶ DetectionWorkerClient.submit(requestId, payload)
        ──▶ worker: detect() (+ CSV masking) + redact() + buildSanitizedCsv()
   ──▶ response matched by requestId; STALE DROPPED; latest applied
   ──▶ workspaceReducer (PROCESSING_START/SUCCESS/ERROR)
   ──▶ WorkspaceViewModel ──▶ components
```

Original input is never mutated. Sanitized output is derived. Mode/category/exclusion changes
re-run; mode switching never alters original.

## Detection pipeline (multi-stage, `src/core/detect.ts`)

1. **CSV masking** (if CSV): same-length `\x00` masking of cell boundaries → no cross-cell matching; offsets preserved.
2. **Stage 1**: email, ipv4, ipv6, pan.
3. **Mask stage-1 spans** → **Stage 2**: aadhaar, credit_card (Luhn).
4. **Mask all strong spans** → **Stage 3**: phone (libphonenumber `findPhoneNumbersInText`, only `isValid`).
5. **Overlap arbitration**: prefer longer span, then type priority, then earlier start; re-slice `value` from original; sorted by offset.
6. **Stable ids** `occ_<type>_<start>_<end>`. Counts + unique (normalized) per type.

## Redaction (`src/core/redaction/redact.ts`)

Filter by selected categories + per-occurrence exclusion; deterministic source order; build
sanitized output by splicing; **actual diff** (`unchanged`/`removed`/`added` with source +
output offsets); `Replacement` records; `AuditSummary`.

- **full_mask** → `[REDACTED]`
- **partial_mask** → `src/core/redaction/partialMask.ts`
- **pseudonymize** → `PseudonymRegistry`, per-type `PREFIX_N`, normalized identity key, in-memory only

`resetSession()` clears session registry. Worker keeps a resettable in-memory registry; **fresh per-process for determinism**.

## Worker orchestration (`src/services/workerClient.ts`)

Typed `WorkerRequest`/`WorkerResponse`. Request ids. Submitting a new request cancels prior
pending; stale responses dropped; `WorkerCancelledError`; worker `error`/`messageerror`
reject pending; `reset`; `terminate`; `restart`. Real `new Worker(new URL(..., import.meta.url), {type:'module'})`.
App adds a `seq` stale guard. Debounce `180ms`. Worker failure → `PROCESSING_ERROR`, retry; **no silent fallback fabrication.**

## CSV (`src/services/csv.ts`)

**Papa Parse** `dynamicTyping:false`, `skipEmptyLines:false`; BOM strip; line-ending normalize
(CRLF/CR/LF); irregular → `errors`; header preserved; cells string. Sanitized output:
re-parse sanitized source → re-serialize → **safe-export** (formula injection `'`; pure-numeric
exempt) → `\n`. `exportSafetyTransforms` separate from PII `redactedCount`. Not byte-for-byte.

## Clear session

`CLEAR_SESSION` reducer + worker `restart()` + `reset()` + `resetSession()` + `revokeAllObjectUrls()`.
Sensitive in-memory state dropped. **No secure-memory-erasure claim.**

## CSP & security

Production CSP meta injected at build; `connect-src 'none'`. See `SECURITY.md`, `vite.config.ts`.

## Ownership (multi-agent)

ZEUS→`src/core/`,`tests/unit/core/`,`docs/ENGINE_API.md`; ATHENA→`src/components/`,`src/styles/`,`src/assets/`,UI tests;
OLYMPUS→`tests/e2e/`,`tests/security/`,`tests/fixtures/`,`docs/audit/`; POSEIDON→orchestration/app/services/workers/contracts/config/CI/docs/integration.
We act as integration commander; nothing was overwritten; baseline committed. See `docs/agent-worktrees.md`.
