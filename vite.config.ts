import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

// Content-Security-Policy for the production build. Injected as a meta tag at
// build time only (dev server needs its own websocket for HMR). No external
// connections, no remote scripts, no remote fonts. connect-src 'none' is safe
// because VEIL never performs any network request at runtime.
const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "worker-src 'self'",
  "child-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

function injectProductionCsp(): Plugin {
  return {
    name: 'veil-inject-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '</head>',
        `    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />\n  </head>`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), injectProductionCsp()],
  // VEIL is fully offline-capable. No dev proxy, no external origins.
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  worker: {
    format: 'es',
  },
});
