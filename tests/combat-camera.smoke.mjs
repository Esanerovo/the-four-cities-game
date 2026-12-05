import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 844, height: 390 },
  ]) {
    if (process.env.REDUCED_MOTION && viewport.width !== 1024) continue;
    const phone = viewport.width === 844;
    const context = await browser.newContext({
      viewport,
      hasTouch: phone,
      reducedMotion: process.env.REDUCED_MOTION ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.playerX);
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
    }
    await travel('a', 'X', 560, -1);
    await travel('w', 'Y', 755, -1);
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'sparring',
    );
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    async function action(name, key) {
      if (phone) await page.getByRole('button', { name, exact: true }).tap();
      else await page.keyboard.press(key);
    }
    const state = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.combat));
    const camera = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.combatCamera));
    await action('Interact', 'e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    await page.waitForTimeout(300);
    assert.ok((await camera()).zoom <= 1.1001, 'combat framing should respect the zoom ceiling');
    await action('End fight', 'e');
    await page.waitForFunction(() => {
      const s = JSON.parse(document.querySelector('canvas').dataset.combat);
      return !s.active && !s.recovery;
    });
    assert.equal(await page.evaluate(() => document.body.dataset.combatView), 'false');
    if (phone) assert.equal(await page.locator('#touch-run').isVisible(), true);
    await action('Interact', 'e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    assert.doesNotMatch(await page.locator('#combat-status').innerText(), /Health \d|Stamina \d/);
    await action('Guard', 'b');
    if (phone) {
      assert.equal(await page.locator('#touch-run').isVisible(), false);
      assert.equal(
        await page.getByRole('button', { name: 'End fight', exact: true }).isVisible(),
        true,
      );
      const buttons = await page
        .locator('.in-combat .touch-actions button:not([hidden])')
        .evaluateAll((items) =>
          items.map((item) => {
            const r = item.getBoundingClientRect();
            return { name: item.textContent, x: r.x, y: r.y, width: r.width, height: r.height };
          }),
        );
      for (const r of buttons) {
        assert.ok(r.width >= 44 && r.height >= 44, r.name + ' touch target');
        assert.ok(r.x >= 0 && r.x + r.width <= viewport.width, r.name + ' within screen');
      }
    }
    await page.waitForFunction(() =>
      JSON.parse(document.querySelector('canvas').dataset.combatCamera).frames.some(
        (f) => f.id === 'tega' && f.atlas === 'combat-tega' && String(f.frame).endsWith('-1'),
      ),
    );
    await action('Next target', 'q');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).locked === 'partner-0',
    );
    await action('Next target', 'q');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).locked === null,
    );
    await action('Next target', 'q');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).locked === 'partner-0',
    );
    for (const angle of [90, 180, 270, 0]) {
      if (phone) await page.getByRole('button', { name: /^Angle/ }).tap();
      else await page.keyboard.press('c');
      await page.waitForFunction(
        (angle) =>
          JSON.parse(document.querySelector('canvas').dataset.combatCamera).angle === angle,
        angle,
      );
      await page.keyboard.down('d');
      await page.waitForFunction((angle) => {
        const c = document.querySelector('canvas'),
          a = (angle * Math.PI) / 180;
        const x = Number(c.dataset.velocityX),
          y = Number(c.dataset.velocityY);
        const rx = x * Math.cos(a) - y * Math.sin(a),
          ry = x * Math.sin(a) + y * Math.cos(a);
        return rx - ry > 1 && Math.abs(rx + ry) < 1;
      }, angle);
      await page.keyboard.up('d');
      await page.screenshot({ path: `artifacts/combat-angle-${viewport.width}-${angle}.png` });
    }
    await page
      .waitForFunction(() => {
        const c = document.querySelector('canvas'),
          s = JSON.parse(c.dataset.combat);
        return (
          s.counterTime > 150 &&
          s.opponents.some(
            (p) =>
              p.health > 0 &&
              Math.hypot(p.x - Number(c.dataset.playerX), p.y - Number(c.dataset.playerY)) < 60,
          )
        );
      })
      .catch(async (error) => {
        console.log(
          'Counter wait failure',
          viewport,
          await state(),
          await page.locator('canvas').getAttribute('data-player-x'),
          await page.locator('canvas').getAttribute('data-player-y'),
        );
        await page.screenshot({ path: `artifacts/combat-counter-failure-${viewport.width}.png` });
        throw error;
      });
    const before = (await state()).opponents.reduce((n, p) => n + p.health, 0);
    await action('Punch', 'f');
    await page
      .waitForFunction(
        (before) =>
          JSON.parse(document.querySelector('canvas').dataset.combat).opponents.reduce(
            (n, p) => n + p.health,
            0,
          ) <=
          before - 30,
        before,
      )
      .catch(async (error) => {
        console.log('Counter punch failure', viewport, await state());
        throw error;
      });
    await action('Dodge', 'Space');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).dodgeTime > 0,
    );
    await action('Dodge', 'Space');
    assert.ok((await state()).dodgeCooldown > 0);
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(200);
    const frozen = await state();
    await page.keyboard.press('Space');
    await page.keyboard.press('q');
    await page.keyboard.press('c');
    await page.waitForTimeout(400);
    assert.deepEqual(await state(), frozen);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await action('Guard', 'b');
    for (let n = 0; n < 30 && (await state()).active; n++) {
      if (await page.locator('#fight-style-menu').isVisible())
        await page.getByRole('button', { name: 'Boxing · Trainer 2', exact: true }).click();
      await action('Punch', 'f');
      await page.waitForTimeout(470);
    }
    await page.getByText('You won!', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Watch victory replay', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    const recovery = (await state()).recovery;
    await page.waitForTimeout(350);
    if (process.env.REDUCED_MOTION) assert.equal((await camera()).angle, 0);
    else assert.ok((await camera()).angle > 0);
    assert.equal((await state()).recovery, recovery);
    if (phone) await page.setViewportSize({ width: 844, height: 390 });
    await page.screenshot({ path: `artifacts/combat-orbit-${viewport.width}.png` });
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(150);
    const pausedCamera = await camera();
    await page.waitForTimeout(400);
    assert.deepEqual(await camera(), pausedCamera);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.getByRole('button', { name: 'Skip replay · Enter', exact: true }).click();
    await page.waitForFunction(
      () => !JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    assert.equal(await page.evaluate(() => document.body.dataset.combatView), 'false');
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    await page.getByRole('button', { name: 'Watch victory replay', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    await page.waitForFunction(
      () => !JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    assert.equal(await page.evaluate(() => document.body.dataset.combatView), 'false');
    await page.getByRole('button', { name: 'Watch victory replay', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(
      () => !JSON.parse(document.querySelector('canvas').dataset.combatCamera).replaying,
    );
    assert.equal((await camera()).angle, 0);
    assert.equal((await state()).health, 100);
    assert.equal((await state()).locked, null);
    assert.equal(
      await page.getByRole('button', { name: 'Watch victory replay', exact: true }).isVisible(),
      false,
    );
    console.log(
      `PASS combat camera ${viewport.width}: four angles, screen-relative controls, lock cycle, guarded counter, dodge cooldown, pause, victory orbit/rotation/skip and unchanged save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
