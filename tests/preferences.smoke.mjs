import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5176/';
const safari = Boolean(process.env.PREF_WEBKIT);
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ channel: 'msedge', headless: true });
const key = 'fourcities.controls.v1';
await mkdir('artifacts', { recursive: true });
try {
  for (const touch of [true, false]) {
    const initial = touch ? { width: 667, height: 250 } : { width: 1280, height: 800 };
    const page = await browser.newPage({
      viewport: initial,
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: 'no-preference',
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await page.addInitScript((key) => {
      if (!globalThis.sessionStorage.getItem('seeded')) {
        globalThis.localStorage.setItem(
          key,
          JSON.stringify({ sensitivity: 0.65, opacity: 0.8, vibration: true, leftHanded: false }),
        );
        globalThis.localStorage.setItem('fourcities.audio.muted', 'true');
        globalThis.sessionStorage.setItem('seeded', 'yes');
      }
      const pad = {
        id: 'Standard test pad',
        index: 0,
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
      };
      Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad] });
    }, key);
    const one = (s) => page.locator(s);
    const press = async (s) => (touch ? one(s).tap() : one(s).click());
    const saved = () => page.evaluate((k) => JSON.parse(globalThis.localStorage.getItem(k)), key);
    const snap = async (tag) =>
      page.screenshot({
        path:
          'artifacts/preferences-' +
          (safari ? 'webkit' : 'edge') +
          '-' +
          page.viewportSize().width +
          '-' +
          tag +
          '.png',
        animations: 'disabled',
      });
    const check = async (selectors) => {
      const result = await page.evaluate((selectors) => {
        const boxes = selectors.map((s) => [s, document.querySelector(s)?.getBoundingClientRect()]);
        const errors = [];
        for (let i = 0; i < boxes.length; i++) {
          const [s, r] = boxes[i];
          if (
            !r ||
            !r.width ||
            r.left < -0.6 ||
            r.top < -0.6 ||
            r.right > globalThis.innerWidth + 0.6 ||
            r.bottom > globalThis.innerHeight + 0.6
          )
            errors.push([s, r?.toJSON()]);
          else
            for (const [name, o] of boxes.slice(0, i)) {
              if (
                o &&
                Math.min(o.right, r.right) - Math.max(r.left, o.left) > 1 &&
                Math.min(o.bottom, r.bottom) - Math.max(r.top, o.top) > 1
              )
                errors.push([s, name, 'overlap']);
            }
        }
        return errors;
      }, selectors);
      assert.deepEqual(result, []);
    };
    const assertNoOverflow = async (host) =>
      assert.ok(
        await one(host).evaluate((e) => e.scrollWidth <= e.clientWidth + 2),
        host + ' overflows horizontally',
      );
    // Hold each edge until at least one game frame has polled the virtual controller.
    const pollInput = () =>
      page.evaluate(
        () =>
          new Promise((done) =>
            globalThis.requestAnimationFrame(() =>
              globalThis.requestAnimationFrame(() => done(true)),
            ),
          ),
      );
    const pad = async (i) => {
      await page.evaluate((i) => {
        globalThis.navigator.getGamepads()[0].buttons[i].pressed = true;
      }, i);
      await pollInput();
      await page.evaluate((i) => {
        globalThis.navigator.getGamepads()[0].buttons[i].pressed = false;
      }, i);
      await pollInput();
    };
    const arrows = async (prefix) => {
      await one(prefix + 'sensitivity').focus();
      const initial = Number(await one(prefix + 'sensitivity').inputValue());
      await page.keyboard.press('ArrowRight');
      assert.equal((await saved()).sensitivity, (initial + 5) / 100);
      await page.keyboard.press('ArrowDown');
      assert.ok(await one(prefix + 'lookSpeed').evaluate((el) => document.activeElement === el));
      await pad(15);
      assert.equal((await saved()).lookSpeed, 1.05);
      await pad(14);
      assert.equal((await saved()).lookSpeed, 1);
      await pad(13);
      assert.ok(await one(prefix + 'controlSize').evaluate((el) => document.activeElement === el));
    };
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await one('#overlay[data-start-menu-ready=true]').waitFor();
      await press('#title-settings');
      assert.equal(await one('#setting-sensitivity').inputValue(), '65');
      assert.equal(await one('#setting-muted').getAttribute('aria-pressed'), 'false');
      await arrows('#setting-');
      await press('#setting-left-handed');
      await one('#setting-controlSize').fill('120');
      await one('#setting-opacity').fill('55');
      await one('#setting-hudOpacity').fill('75');
      await press('#setting-textSize');
      await press('#setting-textSize');
      await press('#setting-motion');
      await press('#setting-focus');
      await press('#setting-muted');
      await one('#setting-volume').fill('35');
      assert.equal((await saved()).textSize, 'extra');
      await assertNoOverflow('#title-control-settings');
      await check(['#title-subpanel-back', '#title-control-settings']);
      await snap('title');
      await press('#title-subpanel-back');
      await press('#continue-button');
      await one('#overlay').waitFor({ state: 'hidden' });
      const sizes = touch
        ? [
            { width: 667, height: 250 },
            { width: 844, height: 390 },
          ]
        : [initial];
      for (const viewport of sizes) {
        if (touch) await page.setViewportSize(viewport);
        await page.waitForTimeout(350);
        await snap('street');
        const hud = [
          '#pause-button',
          '#phone-button',
          '#journal-button',
          '#life-button',
          '#city-routes',
        ];
        if (touch)
          hud.push(
            '#thumbstick',
            '#touch-camera',
            '#touch-run',
            '#touch-interact',
            '#mobile-hud-top',
          );
        async function checkHud() {
          const visible = [...hud];
          if (touch) {
            for (const label of ['#interaction-prompt', '#transport-status'])
              if (await one(label).isVisible()) visible.push(label);
          }
          await check(visible);
        }
        await checkHud();
        const large = await one('#thumbstick').boundingBox();
        if (touch) assert.ok(large.x > viewport.width / 2);
        await press('#pause-button');
        await press('#pause-entries [data-pause-view="settings"]');
        assert.equal(await one('#pref-volume').inputValue(), '35');
        assert.equal(await one('#pref-textSize .pref-value').innerText(), 'Extra large');
        assert.equal(await one('#pref-left-handed').getAttribute('aria-pressed'), 'true');
        await check(['#pause-back', '#pause-content']);
        await assertNoOverflow('#pause-content');
        await snap('settings');
        await arrows('#pref-');
        await press('#pref-contrast');
        await press('#pref-left-handed');
        assert.equal(await one('#touch-controls').isHidden(), true);
        await one('#pref-controlSize').fill('85');
        await check(['#pause-back', '#pause-content', '.pref-preview']);
        await press('#pause-back');
        if (touch) {
          await press('#pause-entries [data-pause-view="resume"]');
          await one('#overlay').waitFor({ state: 'hidden' });
          const small = await one('#thumbstick').boundingBox();
          assert.ok(small.width < large.width && small.x < viewport.width / 2);
          await checkHud();
          await press('#pause-button');
        }
        await press('#pause-entries [data-pause-view="controls"]');
        assert.equal(await one('#pref-controlSize').inputValue(), '85');
        await one('#pref-controlSize').fill('120');
        await page.keyboard.press('Escape');
        await press('#pause-entries [data-pause-view="inventory"]');
        await check(['#pause-back', '.inv-grid', '.inv-details']);
        await assertNoOverflow('.inv-grid');
        await snap('inventory');
        await press('#pause-back');
        await press('#pause-entries [data-pause-view="map"]');
        await check(['#pause-back', '.city-map-surface']);
        await snap('map');
        await press('#pause-back');
        await press('#pause-entries [data-pause-view="resume"]');
        await one('#overlay').waitFor({ state: 'hidden' });
        await checkHud();
        await snap('right');
        await press('#phone-button');
        await press('[data-phone-app="settings"]');
        await check(['#phone-back', '#phone-content']);
        await assertNoOverflow('#phone-content');
        await arrows('#pref-');
        await press('#pref-left-handed');
        await press('#pref-contrast');
        await press('#pref-motion');
        assert.equal(await one('body').getAttribute('data-motion'), 'full');
        await press('#pref-motion');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await one('body[data-motion=reduce]').waitFor();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await one('body[data-motion=full]').waitFor();
        await press('#pref-motion');
        await snap('phone');
        await page.keyboard.press('Escape');
        await one('#smartphone').waitFor({ state: 'hidden' });
        console.log(
          viewport.width,
          'PASS keyboard, D-pad, Pause, controls, handedness, size, map, inventory, phone and motion',
        );
      }
      await page.reload({ waitUntil: 'domcontentloaded' });
      await one('#overlay[data-start-menu-ready=true]').waitFor();
      await press('#title-settings');
      assert.equal(await one('#setting-left-handed').isChecked(), true);
      assert.equal(await one('#setting-controlSize').inputValue(), '120');
      assert.equal(await one('#setting-volume').inputValue(), '35');
      const other = () =>
        page.evaluate(
          (key) =>
            Object.fromEntries(
              Object.keys(globalThis.localStorage)
                .filter((k) => k !== key)
                .map((k) => [k, globalThis.localStorage.getItem(k)]),
            ),
          key,
        );
      const before = await other();
      await press('#setting-reset');
      assert.deepEqual(await other(), before);
      assert.equal((await saved()).controlSize, 1);
      assert.equal((await saved()).motion, 'system');
      assert.equal((await saved()).leftHanded, false);
      assert.deepEqual(errors, []);
      console.log(initial.width, 'PASS reload and preference-only reset');
    } catch (e) {
      await snap('failure').catch(() => {});
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
