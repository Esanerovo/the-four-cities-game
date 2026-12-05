import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:4173/';
const startupTimeout = Number(process.env.GAME_STARTUP_TIMEOUT_MS ?? 60000);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: startupTimeout });
  const pwa = await page.evaluate(async () => {
    const registration = await window.navigator.serviceWorker.ready;
    const manifestUrl = document.querySelector('link[rel="manifest"]')?.href;
    const manifest = await window.fetch(manifestUrl).then((response) => response.json());
    const cache = await window.caches.keys();
    return {
      scope: registration.scope,
      worker: registration.active?.scriptURL,
      manifestUrl,
      display: manifest.display,
      orientation: manifest.orientation,
      cache,
    };
  });
  assert.ok(pwa.worker?.endsWith('/sw.js'), 'service worker registered');
  assert.ok(pwa.scope.startsWith(new globalThis.URL(url).origin), 'scope stays on the game origin');
  assert.ok(pwa.manifestUrl?.endsWith('/manifest.webmanifest'));
  assert.equal(pwa.display, 'standalone');
  assert.equal(pwa.orientation, 'landscape');
  assert.ok(pwa.cache.length > 0, 'app shell has a cache');
  await page.reload();
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: startupTimeout });
  assert.equal(await page.locator('#continue-button').isVisible(), true);
  assert.deepEqual(errors, []);
  console.log('PASS PWA worker, manifest, cached shell and menu after reload');
  await context.close();
} finally {
  await browser.close();
}
