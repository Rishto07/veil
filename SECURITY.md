# SECURITY

## Threat model

Untrusted input (pasted text, `.txt`, `.csv`, including adversarial CSV, huge inputs,
malformed UTF-8, formula-injection attempts) is processed locally. Primary risks addressed:
PII leakage (to network/storage/logs/URLs), XSS, spreadsheet formula injection, stale/async
races, worker failure, oversized input DoS, path/filename PII leakage, insecure export.

## Privacy-first security

See `PRIVACY.md`. No external transmission; no persistence; no remote scripts/fonts; no
telemetry; restrictive CSP. Security tests assert: no `fetch`/XHR/beacon, no storage writes,
no PII in console, no raw in audit, no `dangerouslySetInnerHTML`.

## Content-Security-Policy (production)

Injected meta at build (`vite.config.ts`):

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;
font-src 'self'; connect-src 'none'; worker-src 'self'; child-src 'self'; object-src 'none';
base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

`connect-src 'none'`. (Style `'unsafe-inline'` retained only because Tailwind/React inline
styles; no inline _scripts_.) Deployment headers also prepared for Firebase Hosting.
`frame-ancestors 'none'` (meta) + recommend `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` at host.

## XSS / injection

- React escaping; no `dangerouslySetInnerHTML`; no `innerHTML`.
- Original text rendered as text; highlights via `<mark>` wrapping React-rendered strings.
- Sanitized output in readonly textarea; no HTML interpretation.
- `noreferrer noopener` on downloads; `<a download>`; `form-action 'none'`.

## CSV formula-injection safe export

`safeExportCell`: neutralize cells whose first char (or first char after leading whitespace)
is `= + - @`, tab, CR, LF with a `'` prefix; **pure numeric strings exempt**; **not** counted
as PII redactions; `exportSafetyTransforms` reported separately. Not byte-for-byte.

## Stale async / worker safety

Request ids; cancel-on-newer; stale-drop; `WorkerCancelledError`; worker `error`/`messageerror`
handling; no fabricated results on failure; `retry`; `restart`.

## Oversized / malformed input

Size limit `MAX_INPUT_BYTES`; extension + content checks; malformed CSV → clear errors, no
crash; UTF-8 BOM; empty handled. Regexes bounded; no catastrophic backtracking on untrusted
length (inputs capped).

## Filenames

Application-generated `veil-sanitized.txt`, `veil-sanitized.csv`, `veil-audit.json`. No
original PII in generated filenames. Original file name shown in-memory only.

## Object URLs

Tracked + revoked on download; `revokeAllObjectUrls()` on clear-session + unmount.

## Dependency hygiene

`npm audit` → 0 vulnerabilities (recorded `docs/audit/npm-audit.json`); CI runs `npm run audit`.
Lockfile committed. No unnecessary dependencies.

## Known limitations

Pattern/validation detection isn't guaranteed-complete; **no secure memory erasure**; no claimed
perfect score. Lighthouse lab results are environment-specific. Not a substitute for manual review
or compliance review.
