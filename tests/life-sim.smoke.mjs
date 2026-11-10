import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of process.env.LIFE_WIDTH
    ? [Number(process.env.LIFE_WIDTH)]
    : [1024, 844, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : width === 844 ? 390 : 768 },
      hasTouch: width !== 1024,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      if (!window.localStorage.getItem('fourcities.life.v1'))
        window.localStorage.setItem(
          'fourcities.life.v1',
          JSON.stringify({
            version: 1,
            energy: 10,
            hunger: 20,
            mood: 15,
            money: 100,
            snacks: 1,
            copies: 0,
            relationships: {},
          }),
        );
    });
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.life);
    await page.waitForTimeout(1800);
    const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.life));
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    await page.keyboard.down('Shift');
    await groundDown(page, 'd');
    await page.waitForTimeout(250);
    const speed = await page
      .locator('canvas')
      .evaluate((c) => Math.hypot(Number(c.dataset.velocityX), Number(c.dataset.velocityY)));
    assert.ok(speed > 195 && speed < 205, 'running remains available at low legacy energy');
    await groundUp(page, 'd');
    await page.keyboard.up('Shift');
    await page.getByRole('button', { name: 'Activities', exact: true }).click();
    await page.screenshot({ path: `artifacts/life-panel-${width}.png` });
    await page.getByRole('button', { name: 'Eat carried snack', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).queue.length === 1,
    );
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(250);
    const frozen = await read();
    await page.waitForTimeout(350);
    assert.deepEqual(await read(), frozen);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).snacks === 0,
    );
    assert.equal((await read()).hunger, 20);
    async function travel(key, axis, goal, sign) {
      await groundDown(page, key);
      try {
        await page.waitForFunction(
          ({ axis, goal, sign }) =>
            sign * Number(document.querySelector('canvas').dataset['player' + axis]) >= sign * goal,
          { axis, goal, sign },
        );
      } catch (error) {
        console.log(
          'Life travel failure',
          width,
          axis,
          goal,
          await page.locator('canvas').evaluate((c) => ({
            x: c.dataset.playerX,
            y: c.dataset.playerY,
            vx: c.dataset.velocityX,
            vy: c.dataset.velocityY,
            target: c.dataset.interactionTarget,
          })),
          await read(),
        );
        await page.screenshot({ path: 'artifacts/life-travel-failure.png' });
        throw error;
      } finally {
        await groundUp(page, key);
      }
    }
    await travel('d', 'X', 780, 1);
    await travel('w', 'Y', 825, -1);
    await travel('d', 'X', 850, 1);
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'food_vendor',
    );
    const selected = await page
      .locator('canvas')
      .evaluate((c) =>
        JSON.parse(c.dataset.cityCamera).selectableActors.find((n) => n.id === 'food_vendor'),
      );
    const rect = await page.locator('canvas').boundingBox();
    if (width === 390)
      await page.mouse.click(rect.x + rect.width - selected.y, rect.y + selected.x);
    else await page.mouse.click(rect.x + selected.x, rect.y + selected.y);
    await page.getByRole('button', { name: 'Eat a warm meal · ₦35', exact: true }).waitFor();
    await page.screenshot({ path: `artifacts/life-food-menu-${width}.png` });
    await page.getByRole('button', { name: 'Eat a warm meal · ₦35', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).queue.length === 1,
    );
    await page.getByRole('button', { name: 'Cancel activities', exact: true }).click();
    await page.waitForTimeout(250);
    assert.equal((await read()).money, 100);
    await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Eat a warm meal · ₦35', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).money === 65,
    );
    assert.equal((await read()).hunger, 20);
    await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Have a friendly chat · Free', exact: true }).click();
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas').dataset.life).relationships.food_vendor === 3,
    );
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    await page.screenshot({ path: `artifacts/life-street-${width}.png` });
    await page.reload();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.life);
    assert.equal((await read()).money, 65);
    assert.equal((await read()).snacks, 0);
    assert.equal((await read()).relationships.food_vendor, 3);
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).money === 500,
    );
    assert.equal((await read()).snacks, 1);
    assert.deepEqual(errors, []);
    console.log(
      'PASS life ' +
        width +
        ': normal run at low legacy energy, inventory snack, paused queue, meal/cancel atomic payment, social familiarity, separate story save, reload and New game',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
