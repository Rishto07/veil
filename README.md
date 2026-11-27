# VEIL

**Privacy without compromise.**

## Live app

**Deployed on Google Firebase Hosting:** **https://project-veil-e6119.web.app** (project `project-veil-e6119`, verified HTTP 200 + strict CSP/security headers + no document content to any server). Static-only; fully client-side.

VEIL is a **browser-native privacy workstation**. Paste raw text or upload a `.txt`/`.csv`
file and VEIL **automatically detects, classifies, highlights, and redacts sensitive PII
entirely on your device** — no data is ever sent to any external server.

Workflow: **Import → Detect → Inspect → Sanitize → Export**, in seconds.

---

## The problem

Organizations and individuals share text logs, resumes, support tickets, and clinical notes
containing sensitive Personally Identifiable Information (PII). Sending that content to any
server, cloud AI, or third-party tool creates privacy and compliance risk. VEIL sanitizes
**locally, in your browser**, before you share.

## What it detects

Mandatory, release-blocking categories (`EntityType`):

| Category        | `EntityType`  | Detection                                                | Validation                                      |
| --------------- | ------------- | -------------------------------------------------------- | ----------------------------------------------- |
| Email addresses | `email`       | RFC-5322-style                                           | format; lowercase-normalized                    |
| Phone numbers   | `phone`       | **Google libphonenumber** (`libphonenumber-js`, bundled) | `isValid`, default country IN; E.164 normalized |
| IPv4            | `ipv4`        | dotted quad                                              | octets 0-255, no embedded match                 |
| IPv6            | `ipv6`        | RFC 4291 incl. `::`, IPv4-mapped                         | full parse; RFC 5952 canonical                  |
| Indian PAN      | `pan`         | `AAAAA9999A`                                             | format (no checksum exists)                     |
| Aadhaar         | `aadhaar`     | 12-digit, `4-4-4` spacing, first digit 2-9               | **Verhoeff** checksum status                    |
| Credit card     | `credit_card` | 13-19 digits, space/dash grouping                        | **Luhn** checksum required                      |

**Luhn validation** prevents false positives on random numeric strings; invalid card
candidates are not emitted. Each `DetectionOccurrence` records **stable id, type, start/end
offset (JS UTF-16 code units, inclusive-start / exclusive-end in original source),
original value, normalized identity, validation status, confidence category, rule id**.
A synthetic, clearly-labeled noisy sample (no real PII) demonstrates every feature.

## Redaction modes

- **Full Mask** — `[REDACTED]`
- **Partial Mask** — category-specific, documented context retained (e.g. `a***@domain`,
  last-4 digits, first octet/hextet); see `docs/ENGINE_API.md`.
- **Consistent Pseudonymization** — repeated normalized identities → identical stable
  placeholders (`EMAIL_1`, `PHONE_2`, `CARD_1`, …); in-memory only; cleared on session reset.

Category selection + **individual occurrence selection** (false-positive review);
excluded/unredacted entities are surfaced and warned about on export.

## Output

- **Live side-by-side diff** (original ↔ sanitized, synchronized scroll, per-span highlights,
  real source→output offsets; raw text rendered safely, never as HTML).
- **Per-category counts, unique counts, redacted counts.**
- **One-click sanitized TXT download** + **sanitized CSV download** (Blob + object URL,
  revoked; descriptive safe filenames; no original PII in filenames; copy-to-clipboard with
  failure handling).
- **Optional privacy-safe JSON audit** — counts + rule ids only; **no raw values, normalized
  identifiers, original input, or pseudonym mappings.**
- **Clear session** — resets state, terminates/recreates the worker, clears mappings, revokes
  object URLs. (No claim of guaranteed secure memory erasure.)

## CSV intelligence

Robust CSV via **Papa Parse**: quoted fields, escaped quotes, embedded commas, multiline
cells, empty cells, Unicode, UTF-8 BOM, headers, CRLF/LF, irregular input with clear errors.
PII inside cells sanitized; **pseudonym consistency across all rows/columns**; logical
structure + unaffected cells preserved; **no numeric-string→number conversion**.
**Safe-export policy**: spreadsheet formula injection (`= + - @`, leading tab/CR/LF/space)
neutralized with a `'` prefix; these **intentional export-safety transforms are counted
separately from PII redactions** in the audit. Sanitized CSV is re-serialized (not
byte-for-byte preserving).

## Real-time processing

**Web Worker** for expensive detection/redaction; **request ids** prevent stale responses;
**debounced** input; **cancellation / worker replacement**; immediate feedback; non-blocking
typing; deterministic output; mode switching never alters original; worker failures surface
(**no silent fabricated results**).

## Privacy model

100% client-side. **No backend, no cloud AI, no analytics/telemetry/tracking, no remote
error reporting, no remote fonts, no third-party runtime scripts, no service-worker caches.**
Sensitive data is **temporary in-memory only**; never written to localStorage / sessionStorage
/ IndexedDB / cookies / URLs / query / history / console. App remains usable offline after
initial load. **Restrictive CSP** in production (`connect-src 'none'`, etc.). See
`PRIVACY.md`, `SECURITY.md`. Usable after initial load without external network access.

## Architecture

`src/contracts/` (source of truth) → pure `src/core/` engine → `src/workers/` →
`src/services/` → `src/app/` + `src/hooks/` + `src/components/`. See `ARCHITECTURE.md`.
Canonical contracts published in `src/contracts/`, `docs/UI_CONTRACT.md`; engine API in
`docs/ENGINE_API.md`. Public engine functions: **`detect`, `redact`, `resetSession`.**

## Tech stack & Google technologies

React 19 · strict TypeScript · Vite · Tailwind CSS · **Lucide** · **Papa Parse** · Vitest ·
**Playwright** · **axe-core** · ESLint · Prettier.

**Google-origin / Google-ecosystem (local engine + static hosting only, no cloud processing):**

- **Google libphonenumber** ecosystem (`libphonenumber-js`) - local phone validation/normalization. **Not a cloud service.**
- **Google Lighthouse** - configured for perf/a11y auditing; see `docs/audit/README.md` (environment blocker documented; no fabricated scores).
- **Firebase Hosting** (Google) - **static-only** hosting; **deployed**: see Live app below. `firebase.json`; **no Firebase Analytics / cloud processing / remote AI**; hosting receives **no document content**. No auth credentials or Firebase cache files are committed. See `docs/DEPLOYMENT.md`.
- Locally bundled assets/fonts; **no remote fonts/scripts**.

**Other tooling (not Google):** **axe-core** (**Deque Systems**) - real accessibility auditing (Playwright e2e). React · TypeScript · Vite · Tailwind · Lucide · Papa Parse · Vitest · Playwright · ESLint · Prettier.

None of these compromise client-side processing; none receive document content.

## Installation

```sh
npm ci                 # or npm install
npm run dev            # http://127.1:5173
```

Node ≥ 20. No environment variables. No network access required at runtime.

## Usage

1. **Paste** text or edit, **drop/upload** `.txt`/`.csv`, or **Load noisy sample**.
2. **Detect**: occurrences highlighted; per-category totals/unique/redacted shown.
3. **Inspect**: occurrence list (validation + confidence + rule); toggle individual occurrences.
4. **Sanitize**: pick **Full Mask / Partial Mask / Consistent Pseudonymization**; pick categories.
5. **Export**: copy, download sanitized TXT/CSV, download privacy-safe JSON audit.
6. **Clear session** anytime. **Retry** on error. **Malformed/oversized** input handled gracefully.

## Supported PII formats

See table above + `docs/ENGINE_API.md`. Input limits: `MAX_INPUT_BYTES` (default **5 MiB**),
`.txt`/`.csv`, UTF-8 + BOM, CRLF/LF; oversized/unsupported/empty handled gracefully.

## Limitations

- Pattern/validation detection is not guaranteed-complete; **no secure memory erasure** claim;
  results should be reviewed before sharing. No guaranteed victory / production readiness.
- Sanitized CSV re-serializes (not byte-for-byte); formula-injection safety is applied on export.
- Libphonenumber validates format/validity, not ownership.
- Lighthouse blocked in this environment; axe-core + build evidence provided instead.
- See `REQUIREMENTS_TRACEABILITY.md`, `TESTING.md`, `PERFORMANCE.md`, `docs/audit/`.

## Testing

```sh
npm run typecheck      # strict TS
npm run lint           # ESLint
npm test               # unit + integration + security (Vitest)
npm run test:e2e       # Playwright + axe-core
npm run build          # production build
npm run audit          # npm audit
npm run check          # all of the above
```

Actual results recorded in `TESTING.md`. CI: `.github/workflows/ci.yml`.

## Documentation

`ARCHITECTURE.md` · `SECURITY.md` · `PRIVACY.md` · `TESTING.md` · `PERFORMANCE.md` ·
`PROMPT_LOG.md` · `REQUIREMENTS_TRACEABILITY.md` · `docs/ENGINE_API.md` ·
`docs/UI_CONTRACT.md` · `docs/DEPLOYMENT.md` · `docs/agent-worktrees.md` · `docs/audit/`.

## License

MIT — see `LICENSE`.
