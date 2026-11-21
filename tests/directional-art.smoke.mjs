import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width !== 1024 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    if (!process.env.GAME_URL)
      await page.waitForFunction(() =>
        document
          .querySelector('canvas')
          .dataset.characterFrames?.includes('tega:directional-tega:'),
      );
    if (!process.env.GAME_URL && viewport.width === 1024) {
      const keys = [['s'], ['s', 'd'], ['d'], ['w', 'd'], ['w'], ['w', 'a'], ['a'], ['s', 'a']];
      for (const [direction, combination] of keys.entries()) {
        for (const key of combination) await page.keyboard.down(key);
        await page
          .waitForFunction(
            (direction) =>
              new RegExp(
                'tega:walk-tega-' +
                  Math.floor(direction / 2) +
                  ':tega-walk-' +
                  direction +
                  '-[0-7]',
              ).test(document.querySelector('canvas').dataset.characterFrames),
            direction,
          )
          .catch(async (error) => {
            console.log(
              'Direction failure',
              direction,
              await page.locator('canvas').getAttribute('data-character-frames'),
            );
            await page.screenshot({ path: 'artifacts/directional-failure.png' });
            throw error;
          });
        await page.evaluate((keys) => {
          for (const key of keys)
            window.dispatchEvent(
              new window.KeyboardEvent('keyup', {
                code: 'Key' + key.toUpperCase(),
                key,
                keyCode: key.toUpperCase().charCodeAt(0),
                which: key.toUpperCase().charCodeAt(0),
                bubbles: true,
              }),
            );
        }, combination);
        await page.waitForFunction(
          (direction) =>
            document
              .querySelector('canvas')
              .dataset.characterFrames.includes('tega:directional-tega:tega-' + direction + '-0'),
          direction,
        );
        for (const key of combination) await page.keyboard.up(key);
      }
    }
    if (!process.env.GAME_URL && viewport.width !== 1024) {
      const cdp = await context.newCDPSession(page);
      const stick = await page.locator('#thumbstick').boundingBox();
      assert.ok(stick);
      const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
      for (const [direction, vector] of [
        [0, 1],
        [1, 1],
        [1, 0],
        [1, -1],
        [0, -1],
        [-1, -1],
        [-1, 0],
        [-1, 1],
      ].entries()) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ id: 1, ...center }],
        });
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ id: 1, x: center.x + vector[0] * 18, y: center.y + vector[1] * 18 }],
        });
        await page.waitForFunction(
          (direction) =>
            new RegExp(
              'tega:walk-tega-' + Math.floor(direction / 2) + ':tega-walk-' + direction + '-[0-7]',
            ).test(document.querySelector('canvas').dataset.characterFrames),
          direction,
        );
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(
          (direction) =>
            document
              .querySelector('canvas')
              .dataset.characterFrames.includes('tega:directional-tega:tega-' + direction + '-0'),
          direction,
        );
      }
    }
    const saved = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'Character designs', exact: true }).click();
    const select = page.getByRole('combobox', { name: 'Character design' });
    const ids = await select
      .locator('option')
      .evaluateAll((options) => options.map((o) => o.value));
    assert.equal(ids.length, 22);
    assert.ok(ids.includes('courtyard_commuter'));
    for (const id of ids) {
      await select.selectOption(id);
      const image = page.locator('#story-content [role="img"]');
      assert.ok((await image.getAttribute('aria-label')).includes('Front'));
      for (const direction of [
        'Front right',
        'Right',
        'Back right',
        'Back',
        'Back left',
        'Left',
        'Front left',
        'Front',
      ]) {
        await page.getByRole('button', { name: 'Turn right', exact: true }).click();
        assert.ok((await image.getAttribute('aria-label')).includes(' · ' + direction + ' · Idle'));
      }
      await page.getByRole('button', { name: 'Change pose', exact: true }).click();
      assert.match(await image.getAttribute('aria-label'), /Walking step 1/);
      await page.getByRole('button', { name: 'Change pose', exact: true }).click();
      assert.match(await image.getAttribute('aria-label'), /Walking step 2/);
      await page.getByRole('button', { name: 'Change pose', exact: true }).click();
    }
    await select.selectOption('courtyard_commuter');
    await select.scrollIntoViewIfNeeded();
    if (viewport.height < 500) {
      const bounds = await page.getByRole('img', { name: /Courtyard commuter/ }).boundingBox();
      assert.ok(bounds && bounds.y + bounds.height <= viewport.height + 1);
    }
    await page.screenshot({
      path: `artifacts/directional-viewer-${process.env.GAME_URL ? 'production' : 'dev'}-${viewport.width}.png`,
    });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    await page.getByRole('button', { name: 'Back to journal', exact: true }).click();
    await page.getByRole('button', { name: 'Close journal', exact: true }).click();
    assert.deepEqual(errors, []);
    console.log(
      `PASS directional art: 22 characters × 8 facings × 3 poses, ${viewport.width}×${viewport.height}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
