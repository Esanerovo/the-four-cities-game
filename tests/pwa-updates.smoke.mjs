import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { URL } from 'node:url';
import { chromium, webkit } from 'playwright';

const base = process.env.GAME_BASE_PATH ?? '/';
const currentBuild = resolve(process.env.PWA_DIST ?? 'dist');
const legacyBuild = process.env.PWA_LEGACY_DIST && resolve(process.env.PWA_LEGACY_DIST);
const startupTimeout = Number(process.env.GAME_STARTUP_TIMEOUT_MS ?? 60_000);
const mime = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

let build = currentBuild;
let version = 'first';
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(build, pathname === base ? 'index.html' : pathname.slice(base.length));
    if (!pathname.startsWith(base) || !file.startsWith(build + sep)) {
      response.writeHead(404).end();
      return;
    }

    let body = await readFile(file);
    if (build === currentBuild && file === resolve(build, 'index.html')) {
      body = body
        .toString()
        .replace('<html lang="en">', `<html lang="en" data-release="${version}">`);
    } else if (build === currentBuild && file === resolve(build, 'sw.js')) {
      // Simulate a new deployed HTML revision using the generated Workbox manifest.
      const pattern = /(url:"index\.html",revision:")[^"]+/;
      assert.match(body.toString(), pattern);
      body = body.toString().replace(pattern, `$1${version}`);
    }
    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
    });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});

await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const url = `http://127.0.0.1:${server.address().port}${base}`;
const browser = await (process.env.PWA_WEBKIT === '1'
  ? webkit.launch()
  : chromium.launch({ channel: 'msedge' }));

const waitForMenu = (page) =>
  page.locator('#continue-button').waitFor({ state: 'visible', timeout: startupTimeout });
const waitForControl = (page) =>
  page.waitForFunction(() => window.navigator.serviceWorker.controller?.state === 'activated');
const waitForRelease = (page, release) =>
  page.waitForFunction(
    (expected) => document.documentElement.dataset.release === expected,
    release,
  );

try {
  for (const upgradeLegacy of legacyBuild ? [false, true] : [false]) {
    build = upgradeLegacy ? legacyBuild : currentBuild;
    version = 'first';
    const context = await browser.newContext({
      viewport: { width: 667, height: 250 },
      hasTouch: true,
    });
    try {
      const page = await context.newPage();
      const errors = [];
      let navigations = 0;
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.text().startsWith('Failed to load asset:')) errors.push(message.text());
      });
      page.on('framenavigated', (frame) => {
        if (frame === page.mainFrame()) navigations++;
      });

      await page.goto(`${url}?test=pwa`);
      await waitForMenu(page);
      await page.evaluate(async () => {
        await window.navigator.serviceWorker.ready;
        window.localStorage.setItem('pwa-test-save', 'keep through update');
      });
      if (upgradeLegacy) {
        // The shipped registrar does not claim clients on first install.
        await page.reload();
        await waitForControl(page);
        build = currentBuild;
        await page.evaluate(async () => {
          const registration = await window.navigator.serviceWorker.getRegistration();
          await registration.update();
        });
        await waitForRelease(page, 'first');
        await waitForMenu(page);
        assert.equal(navigations, 3, 'an already-open legacy tab reloads once on upgrade');
      } else {
        await waitForControl(page);
        assert.equal(navigations, 1, 'first install does not reload');
      }

      const beforeUpgrade = navigations;
      version = 'second';
      // Exercise the actual registrar rather than explicitly calling registration.update().
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await waitForRelease(page, 'second');
      await waitForMenu(page);
      await waitForControl(page);
      assert.equal(
        navigations,
        beforeUpgrade + 1,
        'an open tab reloads exactly once for an update',
      );
      assert.equal(page.url(), `${url}?test=pwa`, 'update keeps the current game URL');
      assert.equal(
        await page.evaluate(() => window.localStorage.getItem('pwa-test-save')),
        'keep through update',
      );

      // The controlled, online load above has warmed the artwork cache.
      await context.setOffline(true);
      await page.reload();
      await waitForRelease(page, 'second');
      await waitForMenu(page);
      const manifest = await page.evaluate(async () => {
        const url = document.querySelector('link[rel="manifest"]').href;
        return window.fetch(url).then((response) => response.json());
      });
      assert.equal(manifest.display, 'standalone');
      assert.equal(manifest.orientation, 'landscape');
      assert.deepEqual(errors, []);
      console.log(
        `PASS ${upgradeLegacy ? 'legacy migration' : 'first install'}, auto-update, save and offline boot (${base})`,
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
