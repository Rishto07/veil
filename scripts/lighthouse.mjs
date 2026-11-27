import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const url = 'http://127.0.0.1:4173';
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
  '127.0.0.1',
  '--port',
  '4173',
  '--strictPort',
]);

try {
  await waitForPreview();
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
  preview.kill();
}
