import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('accessibility: no axe violations on initial + loaded sample', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'VEIL' })).toBeVisible();

  const initial = await new AxeBuilder({ page }).analyze();
  expect(initial.violations, JSON.stringify(initial.violations, null, 2)).toEqual([]);

  await page.getByRole('button', { name: /load noisy sample/i }).click();
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });

  const loaded = await new AxeBuilder({ page }).analyze();
  expect(loaded.violations, JSON.stringify(loaded.violations, null, 2)).toEqual([]);

  // Toggle to dark theme and re-verify accessibility
  await page.locator('button[aria-label="Switch to dark theme"]').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  // Measure the settled theme, not intermediate colors from Tailwind's transition-colors animation.
  await page.waitForTimeout(300);
  const darkLoaded = await new AxeBuilder({ page }).analyze();
  expect(darkLoaded.violations, JSON.stringify(darkLoaded.violations, null, 2)).toEqual([]);
});

test('CSP meta present in production build', async ({ page }) => {
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toBeTruthy();
  expect(csp).toContain("connect-src 'none'");
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("script-src 'self'");
});

test('no remote fonts / third-party scripts', async ({ page }) => {
  const remote: string[] = [];
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith('http://127.0.0.1:4173') && !u.startsWith('data:') && !u.startsWith('blob:'))
      remote.push(u);
  });
  await page.goto('/');
  await page.getByRole('button', { name: /load noisy sample/i }).click();
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  expect(remote).toEqual([]);
});

test('security: no sensitive data in browser storage', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/document text/i).fill('secret alice@x.com 4111111111111111');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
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
  expect(storage.local).toEqual({});
  expect(storage.session).toEqual({});
  expect(storage.cookie).toBe('');
  expect(storage.indexedDb).toEqual([]);
  expect(storage.caches).toEqual([]);
  expect(storage.serviceWorkers).toEqual([]);
  expect(storage.url).not.toContain('alice@x.com');
  expect(storage.url).not.toContain('4111111111111111');
});

test('usable after initial loading with external network disabled', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'VEIL' })).toBeVisible();
  // Block all external network after initial load (keep local server reachable).
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  await page.getByLabel(/document text/i).fill('offline a@x.com +91 98765 43210');
  await expect(page.getByText(/[1-9]\d* occurrence/i)).toBeVisible({ timeout: 10000 });
  const out = page.locator('#sanitized-output');
  await expect(out).not.toHaveValue(/a@x\.com/);
  await expect(out).toHaveValue(/offline/);
});
