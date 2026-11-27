/**
 * Live production verification against the deployed VEIL app (no fabrication).
 * Runs real Playwright Chromium + axe-core checks and prints evidence.
 */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const LIVE_URL = process.env.VEIL_LIVE_URL || 'https://project-veil-e6119.web.app';
const lines = [];
const ok = (cond, msg) => {
  lines.push(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  return cond;
};
const note = (msg) => lines.push(`      ${msg}`);

const SECRET =
  'Secret alice.secret@example.com +91 98765 43210 4111111111111111 PAN ABCDE1234F Aadhaar 2345 6789 0124 IPv4 192.168.1.42 IPv6 ::1 invalid-card 4111111111111112';

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext();
const page = await ctx.newPage();

const externalRequests = [];
page.on('request', (req) => {
  const u = req.url();
  const base = new URL(LIVE_URL).origin;
  if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) externalRequests.push(u);
});
const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('pageerror', (e) => consoleErrors.push(e.message));

// --- initial load + CSP ---
const resp = await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
ok(resp && resp.status() === 200, `HTTP ${resp?.status()}`);
const headers = resp ? await resp.allHeaders() : {};
const cspHeader = headers['content-security-policy'] || '';
ok(/connect-src 'none'/.test(cspHeader), `CSP header connect-src 'none'`);
ok(/default-src 'self'/.test(cspHeader), `CSP header default-src 'self'`);
ok(/object-src 'none'/.test(cspHeader), `CSP object-src 'none'`);
ok(headers['x-content-type-options'] === 'nosniff', `X-Content-Type-Options nosniff`);
const cspMeta = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
ok(!!cspMeta && /connect-src 'none'/.test(cspMeta), `CSP meta connect-src 'none'`);
note(`CSP header: ${cspHeader}`);

ok(await page.getByRole('heading', { name: 'VEIL' }).isVisible(), 'VEIL heading visible');

// --- network privacy: no external requests, nothing document-related sent ---
ok(externalRequests.length === 0, `no external requests on load (${externalRequests.length})`);

// --- PASTE + detection of every mandatory type ---
await page.getByLabel(/document text/i).fill(SECRET);
await page.getByText(/[1-9]\d* occurrence/i).waitFor({ timeout: 10000 });
const occText = await page.locator('section[aria-labelledby="occ-heading"]').innerText();
for (const [label, needle] of [
  ['email', 'alice.secret@example.com'],
  ['phone', '+91 98765 43210'],
  ['IPv4', '192.168.1.42'],
  ['IPv6', '::1'],
  ['PAN', 'ABCDE1234F'],
  ['Aadhaar', '2345'],
  ['card', '4111111111111111'],
]) {
  ok(occText.includes(needle), `detection highlights/lists ${label}`);
}
const cardRows = await page
  .getByRole('checkbox', { name: /redact credit card occurrence/i })
  .evaluateAll((checkboxes) => checkboxes.map((checkbox) => checkbox.parentElement?.innerText ?? ''));
ok(
  cardRows.every((row) => !row.includes('4111111111111112')),
  'invalid Luhn candidate not emitted as card',
);

// output not containing raw PII
let out = await page.locator('#sanitized-output').inputValue();
ok(!out.includes('alice.secret@example.com'), 'no raw email in sanitized output');
ok(!out.includes('4111111111111111'), 'no raw card in sanitized output');
ok(!out.includes('9876543210'), 'no raw phone digits in sanitized output');

// invalid Luhn candidate retained (not falsely redacted as card)
ok(out.includes('4111111111111112'), 'invalid card candidate not redacted');

// --- all three redaction modes ---
// full mask
ok(out.includes('[REDACTED]'), 'Full Mask [REDACTED]');
// partial
await page.getByRole('radio', { name: /partial mask/i }).click();
await page.waitForTimeout(300);
out = await page.locator('#sanitized-output').inputValue();
ok(/a\*\*\*@example\.com/.test(out), 'Partial Mask email a***@domain');
ok(/\*+1111/.test(out), 'Partial Mask card last4');
// pseudonymize
await page.getByRole('radio', { name: /pseudonymization/i }).click();
await page.waitForTimeout(300);
out = await page.locator('#sanitized-output').inputValue();
ok(/EMAIL_1/.test(out), 'Pseudonymization EMAIL_1');
ok(!out.includes('alice.secret@example.com'), 'Pseudonymization removes raw');

// --- diff + counts ---
ok(await page.getByLabel(/original text with detected spans highlighted/i).isVisible(), 'diff original pane');
ok(await page.getByLabel(/sanitized text with replacements highlighted/i).isVisible(), 'diff sanitized pane');
ok(await page.getByRole('heading', { name: /detection summary/i }).isVisible(), 'entity counts panel');

// --- original not modified by mode switching ---
const orig = await page.getByLabel(/document text/i).inputValue();
ok(orig === SECRET, 'mode switching does not modify original input');

// --- noisy sample loader ---
await page.getByRole('button', { name: /load noisy sample/i }).click();
await page.getByText(/[1-9]\d* occurrence/i).waitFor({ timeout: 10000 });
ok(true, 'one-click noisy sample loader');
ok((await page.locator('body').innerText()).includes('SYNTHETIC SAMPLE'), 'sample clearly labeled synthetic');

// --- TXT download ---
{
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /download sanitized txt/i }).click();
  const download = await dl;
  ok(
    download.suggestedFilename() === 'veil-sanitized.txt',
    `TXT download filename ${download.suggestedFilename()}`,
  );
}

// --- CSV import + sanitized CSV download ---
await page.getByLabel(/document text/i).fill(''); // clear paste
await page.locator('input[type=file]').setInputFiles({
  name: 'data.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from('name,email\nAlice,alice@x.com\nBob,alice@x.com'),
});
await page.getByText(/[1-9]\d* occurrence/i).waitFor({ timeout: 10000 });
{
  const csvOut = await page.locator('#sanitized-output').inputValue();
  ok(!csvOut.includes('alice@x.com'), 'CSV cell PII redacted');
  ok(csvOut.includes('Alice') && csvOut.split('\n').length === 3, 'CSV structure preserved');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /download sanitized csv/i }).click();
  const download = await dl;
  ok(
    download.suggestedFilename() === 'veil-sanitized.csv',
    `CSV download filename ${download.suggestedFilename()}`,
  );
}

// --- privacy-safe audit ---
{
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /privacy-safe audit/i }).click();
  const download = await dl;
  ok(download.suggestedFilename() === 'veil-audit.json', 'audit filename');
}

// --- no PII in storage; no console errors ---
const storage = await page.evaluate(async () => ({
  local: { ...localStorage },
  session: { ...sessionStorage },
  cookie: document.cookie,
  indexedDb: typeof indexedDB.databases === 'function' ? await indexedDB.databases() : [],
  caches: 'caches' in window ? await caches.keys() : [],
  serviceWorkers:
    'serviceWorker' in navigator
      ? (await navigator.serviceWorker.getRegistrations()).map((registration) => registration.scope)
      : [],
  url: location.href,
}));
ok(
  Object.keys(storage.local).length === 0 &&
    Object.keys(storage.session).length === 0 &&
    storage.cookie === '' &&
    storage.indexedDb.length === 0 &&
    storage.caches.length === 0 &&
    storage.serviceWorkers.length === 0 &&
    !storage.url.includes('alice.secret@example.com') &&
    !storage.url.includes('4111111111111111'),
  'no sensitive data in browser storage, URL, caches, IndexedDB, or service workers',
);
ok(externalRequests.length === 0, `no external requests total (${externalRequests.length})`);
ok(consoleErrors.length === 0, `no console/page errors (${consoleErrors.length})`);
if (consoleErrors.length) note('consoleErrors=' + JSON.stringify(consoleErrors));

// --- offline processing after initial load ---
await page.route(/^https?:\/\/(?!project-veil-e6119\.web\.app)/, (r) => r.abort());
await page.getByLabel(/document text/i).fill('offline a@x.com +91 98765 43210');
await page.waitForFunction(
  () => {
    const el = document.getElementById('sanitized-output');
    return !!el && el.value.startsWith('offline') && !el.value.includes('a@x.com');
  },
  null,
  { timeout: 10000 },
);
const offlineOut = await page.locator('#sanitized-output').inputValue();
note('offlineOut=' + JSON.stringify(offlineOut));
ok(
  offlineOut.includes('offline') && !offlineOut.includes('a@x.com'),
  'offline processing (no external network)',
);

// --- accessibility (axe-core) ---
const axe = await new AxeBuilder({ page }).analyze();
ok(axe.violations.length === 0, `axe-core no violations (${axe.violations.length})`);
if (axe.violations.length) note(JSON.stringify(axe.violations.map((v) => v.id)));

// --- session reset ---
await page.getByRole('button', { name: /clear session/i }).click();
ok((await page.getByLabel(/document text/i).inputValue()) === '', 'clear session resets input');

await browser.close();

mkdirSync('docs/audit', { recursive: true });
const report = [
  `LIVE PRODUCTION VERIFICATION — ${LIVE_URL}`,
  `Run at: ${new Date().toISOString()}`,
  `(Real Playwright Chromium + axe-core; no fabricated results.)`,
  '',
  ...lines,
].join('\n');
writeFileSync('docs/audit/live-production.txt', report + '\n');
console.log(report);
const failed = lines.filter((l) => l.startsWith('FAIL'));
if (failed.length) {
  console.error(`\n${failed.length} FAILURES`);
  process.exit(1);
}
