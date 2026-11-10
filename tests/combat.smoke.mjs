import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const touch = size.width !== 1440;
    const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const state = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.combat));
    async function travel(key, axis, value, sign) {
      await groundDown(page, key);
      try {
        await page.waitForFunction(
          ({ axis, value, sign }) =>
            sign * Number(document.querySelector('canvas').dataset['player' + axis]) >=
            sign * value,
          { axis, value, sign },
        );
      } finally {
        await groundUp(page, key);
      }
      await page.waitForTimeout(150);
    }
    async function action(name, key) {
      if (touch) {
        const active = await page.evaluate(() => document.body.dataset.combat === 'true');
        await page
          .getByRole('button', {
            name: name === 'Interact' && active ? 'End fight' : name,
            exact: true,
          })
          .tap();
      } else await page.keyboard.press(key);
    }
    await travel('a', 'X', 560, -1);
    await travel('w', 'Y', 755, -1);
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'sparring',
    );
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    await action('Interact', 'e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    // Dispatch within one event boundary so slow emulation cannot separate taps beyond cooldown.
    await page.evaluate(() => {
      window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyF' }));
      window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyF' }));
    });
    await page.waitForTimeout(180);
    assert.equal(
      (await state()).opponents.reduce((n, p) => n + p.health, 0),
      100,
      'Rapid taps produce one cooldown-limited hit',
    );
    await action('Guard', 'b');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).guarding,
    );
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(200);
    const frozen = await state();
    assert.equal(frozen.guarding, false);
    await page.keyboard.press('f');
    await page.waitForTimeout(700);
    assert.deepEqual(await state(), frozen, 'Pause freezes health and every combat timer');
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    if (touch) {
      const cdp = await context.newCDPSession(page);
      const stick = await page.locator('#thumbstick').boundingBox();
      const punch = await page.locator('#touch-attack').boundingBox();
      assert.ok(stick && punch);
      const finger = { id: 1, x: stick.x + stick.width / 2 + 18, y: stick.y + stick.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
      await page.waitForFunction(
        () => Number(document.querySelector('canvas').dataset.velocityX) !== 0,
      );
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [
          finger,
          { id: 2, x: punch.x + punch.width / 2, y: punch.y + punch.height / 2 },
        ],
      });
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.combat).cooldown > 0,
      );
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [finger] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await page.screenshot({ path: `artifacts/combat-${size.width}.png`, fullPage: true });
    for (let i = 0; i < 10 && (await state()).active && !(await state()).choosingStyle; i++) {
      await action('Punch', 'f');
      await page.waitForTimeout(480);
    }
    if ((await state()).choosingStyle) {
      await page.getByRole('button', { name: /Boxing/ }).click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.combat).roundBreak === 0,
      );
      for (let i = 0; i < 25 && (await state()).active; i++) {
        await action('Punch', 'f');
        await page.waitForTimeout(480);
      }
    }
    await page.getByText('You won!', { exact: false }).waitFor();
    await page.waitForTimeout(3300);
    assert.equal((await state()).health, 100);
    // The simultaneous thumbstick/punch check can move outside the marker radius.
    const position = await page
      .locator('canvas')
      .evaluate((c) => ({ x: Number(c.dataset.playerX), y: Number(c.dataset.playerY) }));
    if (Math.abs(position.x - 560) > 3)
      await travel(position.x > 560 ? 'a' : 'd', 'X', 560, position.x > 560 ? -1 : 1);
    if (Math.abs(position.y - 755) > 3)
      await travel(position.y > 755 ? 'w' : 's', 'Y', 755, position.y > 755 ? -1 : 1);
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'sparring',
    );
    await action('Interact', 'e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    await action('Guard', 'b');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).health < 100,
    );
    assert.equal((await state()).health, 97, 'Guard reduces the first incoming hit to 3');
    await action('Guard', 'b');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).health === 0,
      undefined,
      { timeout: 35000 },
    );
    await page.getByText('Knocked out', { exact: false }).waitFor();
    await page.waitForTimeout(3300);
    assert.equal((await state()).health, 100);
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(overflow, false);
    await action('Interact', 'e');
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(
      () =>
        !JSON.parse(document.querySelector('canvas').dataset.combat).active &&
        Number(document.querySelector('canvas').dataset.playerY) === 922,
    );
    assert.equal((await state()).health, 100);
    assert.deepEqual(errors, []);
    console.log(
      `PASS combat ${size.width}: cooldown, keyboard/touch, guard, pause, victory, defeat/recovery, unchanged save and layout`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
