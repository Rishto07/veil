import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const host = '127.0.0.1';

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, host, () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Unable to allocate a local preview port.'));
        return;
      }
      server.close((error) => (error ? reject(error) : resolve(address.port)));
    });
  });
}

const configuredPort = process.env.LIGHTHOUSE_PORT
  ? Number.parseInt(process.env.LIGHTHOUSE_PORT, 10)
  : undefined;
if (configuredPort !== undefined && (!Number.isInteger(configuredPort) || configuredPort < 1)) {
  throw new Error('LIGHTHOUSE_PORT must be a positive integer.');
}
const port = configuredPort ?? (await getFreePort());
const url = `http://${host}:${port}`;
const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const chromePath = chromeCandidates.find((candidate) => existsSync(candidate));

if (!chromePath) {
  throw new Error('No supported Chrome installation found. Set CHROME_PATH to a Chrome executable.');
}

function run(command, args, options = {}) {
  return spawn(command, args, { stdio: 'inherit', ...options });
}

async function waitForPreview() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Preview is still starting.
    }
    await delay(250);
  }
  throw new Error(`Preview server did not become ready at ${url}`);
}

const preview = run(process.execPath, [
  'node_modules/vite/bin/vite.js',
  'preview',
  '--host',
  host,
  '--port',
  String(port),
  '--strictPort',
]);
const previewExit = new Promise((resolve) => preview.once('exit', (code) => resolve(code ?? 1)));

try {
  await Promise.race([
    waitForPreview(),
    previewExit.then((code) => {
      throw new Error(`Vite preview exited before becoming ready (exit ${code}).`);
    }),
  ]);
  const lighthouse = run(
    process.execPath,
    [
      'node_modules/lighthouse/cli/index.js',
      url,
      '--quiet',
      '--chrome-flags=--headless=new --disable-gpu',
      '--output=json',
      '--output-path=docs/audit/lighthouse.json',
    ],
    { env: { ...process.env, CHROME_PATH: chromePath } },
  );
  const exitCode = await new Promise((resolve) => lighthouse.once('exit', resolve));
  if (exitCode !== 0) process.exitCode = exitCode ?? 1;
} finally {
  if (preview.exitCode === null) preview.kill();
}
