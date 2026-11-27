# DEPLOYMENT

VEIL is a **static client-side app**. No backend. No runtime secrets. No document content to any server.

## Live production

**Deployed on Google Firebase Hosting.**

- **Project ID:** `project-veil-e6119`
- **Production URL:** **https://project-veil-e6119.web.app**

### Verified (real checks in this environment, 2026-11-27)

- HTTP **200** for `https://project-veil-e6119.web.app`.
- **Content-Security-Policy** header (Firebase `headers` + injected meta):
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'self'; child-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
  `Strict-Transport-Security: max-age=31556926; includeSubDomains; preload`, `frame-ancestors 'none'`, `object-src 'none'`, `connect-src 'none'`.
- **Browser automation against live production** (Playwright Chromium): every mandatory feature, all three redaction modes,
  TXT + CSV + audit downloads, CSP, offline processing, **no external/document network**, accessibility (axe-core).
  See release report + `docs/audit/live-production.txt`.
- **No document content is transmitted**; `connect-src 'none'`; no analytics. Firebase Hosting serves static assets only.

## Build + deploy (authorized)

```sh
npm ci && npm run build
firebase deploy --only hosting --project project-veil-e6119   # requires user-provided Firebase credentials
```

Firebase Hosting **serves static assets only; it never receives document content.** No Firebase Analytics, no cloud
document processing, no remote AI.

## Security headers (configured `firebase.json`)

- `Content-Security-Policy` (as above)
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `connect-src 'none'`.
- VEIL already injects a strict CSP meta; Firebase sends it as a header too.

## Credentials / cache hygiene

- **No authentication credentials, service-account keys, `.firebase/` caches, `firebase-debug.log`, `.firebaserc.backup`,
  or other Firebase artifacts are committed.** `.gitignore` excludes `.firebase/`, `.firebaserc.backup`, `firebase-debug.log`,
  `*serviceAccount*.json`, `*-firebase-adminsdk-*.json`, etc.
- `.firebaserc` contains only the non-secret **project id** `project-veil-e6119`. Credentials come from `firebase login` / ADC at deploy time.
- Obsolete placeholder Firebase configuration backups removed.

`firebase.json` is structurally valid and targets `dist/`, provides the SPA rewrite, and sends the
documented security headers. OLYMPUS Phase II did not deploy from its isolated worktree and did not
modify `.firebaserc` or `firebase.json`; the valid main-repository configuration above remains
authoritative. Any future deployment requires explicit release authorization.

See docs/RELEASE_REPORT.md for verified deployment evidence.
