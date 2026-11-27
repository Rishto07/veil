# DEPLOYMENT

VEIL is a **static client-side app**. No backend. No runtime secrets. No document content to any server.

## Build

```sh
npm ci && npm run build      # → dist/
```

Serve `dist/` over HTTPS from any static host. **No environment variables. No network at runtime.**

## Security headers (recommended at host)

- `Content-Security-Policy`: VEIL already injects a strict meta; ALSO send header:
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## Google Firebase Hosting (optional, static-only)

`firebase.json` + `.firebaserc` prepared. **Firebase Hosting serves static assets only; it
never receives document content.** No Firebase Analytics, no cloud processing, no AI.

```sh
npm run build
firebase deploy --only hosting        # REQUIRES user-provided Firebase credentials
```

**Blocker:** no Firebase credentials/project available in this environment. **Not deployed;
not claimed.** Configuration is ready for an authorized `firebase deploy`.
