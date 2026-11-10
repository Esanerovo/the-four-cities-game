import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const style = process.env.FIGHT_STYLE === 'mma' ? 'MMA' : 'Boxing';
try {
  for (const width of [1024, 844]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 844 ? 390 : 768 },
      hasTouch: width === 844,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.playerX);
    const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.combat));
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
    await page.keyboard.press('e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).health < 100,
    );
    const first = await read();
    assert.equal(first.activeOpponent, 'partner-0');
    assert.equal(first.opponents[1].health, 60);
    assert.equal(first.opponents[1].mode, 'waiting');
    assert.equal(first.opponents[1].x, 600);
    assert.equal(first.opponents[1].y, 650);
    await page.keyboard.press('q');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).locked === 'partner-0',
    );
    await page.screenshot({ path: `artifacts/sequential-round1-${width}.png` });
    async function beat(id) {
      for (let i = 0; i < 16; i++) {
        const s = await read();
        if (!s.opponents.find((p) => p.id === id).health) return;
        await page.keyboard.press('f');
        await page.waitForTimeout(460);
      }
      throw Error('trainer did not go down ' + id);
    }
    await beat('partner-0');
    await page.screenshot({ path: `artifacts/trainer-style-choice-${width}.png` });
    const waitingChoice = await read();
    await page.waitForTimeout(300);
    assert.equal((await read()).health, waitingChoice.health);
    assert.equal((await read()).opponents[1].health, 60);
    await page.getByRole('button', { name: style + ' · Trainer 2', exact: true }).click();
    await page.waitForTimeout(120);
    const between = await read();
    assert.equal(between.opponents[1].health, 60);
    assert.ok(between.active);
    assert.ok(between.roundBreak > 0);
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(120);
    const paused = await read();
    await page.waitForTimeout(350);
    assert.equal((await read()).roundBreak, paused.roundBreak);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    const health = (await read()).health;
    await page.waitForFunction((h) => {
      const c = JSON.parse(document.querySelector('canvas').dataset.combat);
      return c.activeOpponent === 'partner-1' && c.health < h;
    }, health);
    await page.screenshot({ path: `artifacts/sequential-round2-${width}.png` });
    if (style === 'MMA') {
      const before = await read();
      await page.getByRole('button', { name: 'Kick · K', exact: true }).click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.combat).kickTime > 0,
      );
      const after = await read();
      assert.ok(after.stamina < before.stamina - 15);
      assert.ok(after.opponents[1].health < before.opponents[1].health);
      await page.screenshot({ path: `artifacts/mma-kick-${width}.png` });
    }
    await beat('partner-1');
    assert.equal((await read()).active, false);
    assert.ok((await read()).opponents.every((p) => p.health === 0));
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS sequential ' +
        width +
        ': only trainer 1 targets/attacks, waiting trainer untouched/stationary, pause freezes break, trainer 2 engages and deals damage, both defeated, save unchanged',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
