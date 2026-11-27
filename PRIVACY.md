# PRIVACY

**VEIL is browser-native and 100% client-side.** Sensitive document content is processed in
memory in your browser tab.

## What never happens

- No data sent to any external server. No backend. No cloud AI inference. No cloud databases.
- No analytics, telemetry, tracking, session recording, remote error reporting, external logging.
- No remote fonts. No third-party runtime scripts. All assets bundled locally.
- No sensitive data in **localStorage, sessionStorage, IndexedDB, cookies, service-worker
  caches, URLs, query parameters, browser history, console logs.**
- No PII in generated filenames. No raw values / normalized identifiers / original input /
  pseudonym mappings in privacy-safe audit exports.
- No `dangerouslySetInnerHTML`; raw user content rendered as text; offsets into original
  source preserved. No XSS injection surface.

## Where sensitive data lives

Only **temporary application memory**: React state, worker memory, and (transiently) Blob
object URLs which are **revoked** on clear-session/unmount.

**Consistent pseudonymization mapping** lives only in in-memory maps in the worker; cleared on
session reset; never exported.

## Secure memory erasure

**We do not claim secure memory erasure.** JavaScript garbage collection cannot guarantee
physical memory is wiped. "Clear session" resets application state, terminates/resets the
worker, clears mappings, and revokes object URLs; it cannot prove erasure from RAM, swap,
crash dumps, browser caches, or anything you copy out. Treat exported sanitized output as
the only safe artifact; verify it.

## Clear session

Resets all state, terminates + recreates the worker, clears pseudonym mappings, revokes all
object URLs, clears file metadata, error, selection.

## What you control

- Choose categories; exclude individual occurrences; warned when exporting with intentionally
  unredacted detected entities.
- Privacy-safe JSON audit contains counts + rule ids only.
- Review sanitized output before sharing; VEIL detection is not guaranteed-complete.

## Network / offline

Production build uses `connect-src 'none'`. No runtime fetch/XHR/beacon. App remains usable
after initial load without external network access. (Initial `npm ci` fetches packages; runtime
does not.)

## Input limits

`.txt`/`.csv` (extension-checked, not MIME-trusted); `MAX_INPUT_BYTES` default 5 MiB;
oversized/unsupported/empty handled gracefully; UTF-8 + BOM; CRLF/LF. No partial silent
truncation; large inputs rejected, not frozen.
