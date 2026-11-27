import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function downloadedText(download: import('@playwright/test').Download): Promise<string> {
  const path = await download.path();
  if (!path) throw new Error('Playwright did not provide a download path');
  return readFile(path, 'utf8');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('loads, no external requests, no console errors', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith('http://127.0.0.1:4173') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      external.push(url);
    }
  });
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await expect(page.getByRole('heading', { name: 'VEIL' })).toBeVisible();
  await page.getByRole('button', { name: /load noisy sample/i }).click();
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });

  expect(external, `external requests: ${external.join(', ')}`).toEqual([]);
  expect(errors, `console errors: ${errors.join('; ')}`).toEqual([]);
});

test('worker processing + paste detection', async ({ page }) => {
  const ta = page.getByLabel(/document text/i);
  await ta.fill('Reach alice@example.com or +91 98765 43210. Card 4111111111111111. Bad 4111111111111112.');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const out = page.locator('#sanitized-output');
  await expect(out).not.toHaveValue(/alice@example\.com/);
  await expect(out).not.toHaveValue(/4111111111111111/);
  // invalid Luhn candidate NOT redacted
  await expect(out).toHaveValue(/4111111111111112/);
});

test('all three redaction modes', async ({ page }) => {
  const ta = page.getByLabel(/document text/i);
  await ta.fill('a@x.com again a@x.com');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const out = page.locator('#sanitized-output');

  await expect(out).toHaveValue(/\[REDACTED\]/);
  await page.getByRole('radio', { name: /partial mask/i }).click();
  await expect(out).toHaveValue(/a\*\*\*@x\.com/);
  await page.getByRole('radio', { name: /pseudonymization/i }).click();
  await expect(out).toHaveValue(/EMAIL_1/);
  await expect(out).not.toHaveValue(/a@x\.com/);
  // consistent
  const v = await out.inputValue();
  expect((v.match(/EMAIL_1/g) ?? []).length).toBe(2);
});

test('CSV import + sanitized CSV download', async ({ page }) => {
  await page.locator('input[type=file]').setInputFiles({
    name: 'data.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('name,email\nAlice,alice@x.com\nBob,alice@x.com'),
  });
  await expect(page.getByText(/data\.csv/i)).toBeVisible();
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const out = page.locator('#sanitized-output');
  await expect(out).not.toHaveValue(/alice@x\.com/);
  await expect(out).toHaveValue(/Alice/);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /download sanitized csv/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('veil-sanitized.csv');
  const csv = await downloadedText(download);
  expect(csv.split('\n')).toHaveLength(3);
  expect(csv).toContain('Alice');
  expect(csv).not.toContain('alice@x.com');
});

test('sanitized TXT download', async ({ page }) => {
  await page.getByLabel(/document text/i).fill('a@x.com');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /download sanitized txt/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('veil-sanitized.txt');
  expect(await downloadedText(download)).toBe('[REDACTED]');
});

test('privacy-safe audit download', async ({ page }) => {
  await page.getByLabel(/document text/i).fill('secret a@x.com');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /privacy-safe audit/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('veil-audit.json');
  const audit = await downloadedText(download);
  expect(() => JSON.parse(audit)).not.toThrow();
  expect(audit).not.toContain('a@x.com');
  expect(audit).not.toContain('secret');
});

test('hostile markup remains inert and cannot execute', async ({ page }) => {
  await page
    .getByLabel(/document text/i)
    .fill('<img src=x onerror=window.__veilXss=1><svg/onload=window.__veilXss=1> a@x.com');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  expect(await page.locator('img[src="x"]').count()).toBe(0);
  expect(await page.locator('svg[onload]').count()).toBe(0);
  expect(await page.locator('[onerror]').count()).toBe(0);
  expect(
    await page.evaluate(() => (window as typeof window & { __veilXss?: number }).__veilXss),
  ).toBeUndefined();
});

test('a unique secret is never transmitted in a request', async ({ page }) => {
  const secret = `veil-network-secret-${Date.now()}@example.com`;
  const requests: string[] = [];
  page.on('request', (request) => {
    requests.push([request.url(), JSON.stringify(request.headers()), request.postData() ?? ''].join('\n'));
  });
  await page.getByLabel(/document text/i).fill(secret);
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  expect(requests.join('\n')).not.toContain(secret);
});

test('keyboard navigation + clear session', async ({ page }) => {
  const ta = page.getByLabel(/document text/i);
  await ta.fill('a@x.com');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  // keyboard-operable clear
  const clear = page.getByRole('button', { name: /clear session/i });
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(ta).toHaveValue('');
  await expect(page.locator('#sanitized-output')).toHaveValue('');
});

test('visual regression: production CSS loaded, SVG bounded, side-by-side diff and mobile layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const styles = await page.evaluate(() => {
    const sheets = Array.from(document.styleSheets);
    const rulesCount = sheets.reduce((sum, s) => sum + (s.cssRules?.length ?? 0), 0);
    const svg = document.querySelector('header svg');
    const svgRect = svg ? svg.getBoundingClientRect() : null;
    const h1 = document.querySelector('h1');
    const orig = document.querySelector('[aria-label="Original text with detected spans highlighted"]');
    const san = document.querySelector('[aria-label="Sanitized text with replacements highlighted"]');
    return {
      sheetsCount: sheets.length,
      rulesCount,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      svgWidth: svgRect?.width ?? 0,
      svgHeight: svgRect?.height ?? 0,
      h1FontSize: h1 ? getComputedStyle(h1).fontSize : '',
      origRect: orig?.getBoundingClientRect(),
      sanRect: san?.getBoundingClientRect(),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });

  expect(styles.sheetsCount).toBeGreaterThan(0);
  expect(styles.rulesCount).toBeGreaterThan(100);
  expect(styles.bodyBg).not.toBe('rgba(0, 0, 0, 0)');
  expect(styles.svgWidth).toBe(20);
  expect(styles.svgHeight).toBe(20);
  expect(styles.h1FontSize).toBe('18px');
  expect(styles.origRect!.left).toBeLessThan(styles.sanRect!.left);
  expect(styles.scrollWidth).toBeLessThanOrEqual(styles.innerWidth);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    svgWidth: document.querySelector('header svg')?.getBoundingClientRect().width ?? 0,
  }));
  expect(mobile.svgWidth).toBe(20);
  expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.innerWidth);

  for (const vp of [
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 360, height: 800 },
  ]) {
    await page.setViewportSize(vp);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
      overflow.innerWidth,
    );
  }
});
