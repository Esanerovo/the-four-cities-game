import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript(() => {
      globalThis.localStorage.setItem(
        'fourcities.life.v1',
        JSON.stringify({
          version: 1,
          energy: 0,
          hunger: 0,
          mood: 0,
          money: 500,
          snacks: 1,
          copies: 0,
          relationships: {},
        }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(700);
    assert.equal(
      await page.locator('#life-needs, #life-energy, #life-hunger, #life-mood').count(),
      0,
    );
    assert.equal(await page.getByRole('button', { name: 'Activities' }).count(), 1);
    const canvas = page.locator('#game canvas');
    const painted = JSON.parse(
      (await canvas.getAttribute('data-city-camera')) ?? '{}',
    ).paintedBuildings;
    // Developer telemetry is intentionally omitted from the production bundle.
    if (painted !== undefined) assert.deepEqual(painted, []);
    await page.screenshot({
      path: `artifacts/modern-city-core-${phone ? 'phone' : 'desktop'}.png`,
    });
    if (!phone) {
      if ((await canvas.getAttribute('data-velocity-x')) !== null) {
        const velocity = async () => {
          const x = Number(await canvas.getAttribute('data-velocity-x'));
          const y = Number(await canvas.getAttribute('data-velocity-y'));
          return Math.hypot(x, y);
        };
        await page.keyboard.down('d');
        await page.waitForTimeout(180);
        assert.ok(Math.abs((await velocity()) - 120) < 3, 'normal walking speed');
        await page.keyboard.up('d');
        await page.keyboard.down('Shift');
        await page.keyboard.down('d');
        await page.waitForTimeout(180);
        assert.ok(
          Math.abs((await velocity()) - 200) < 3,
          'run stays available at zero legacy energy',
        );
        await page.keyboard.up('d');
        await page.keyboard.up('Shift');
      }
      await page.getByRole('button', { name: 'Activities' }).click();
      const dialog = page.getByRole('dialog');
      assert.doesNotMatch(await dialog.innerText(), /Hunger \d|Mood \d|Energy \d/i);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(() => {
    globalThis.localStorage.setItem(
      'fourcities.tideward.expansion.v1',
      JSON.stringify({
        version: 1,
        completed: [],
        introduction: false,
        position: { x: -700, y: -1600 },
      }),
    );
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'artifacts/modern-city-expansion-desktop.png' });
  await page.getByRole('button', { name: 'City routes' }).click();
  await page.getByRole('button', { name: 'View the full city' }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'artifacts/modern-city-overview-desktop.png' });
  assert.deepEqual(errors, []);
  await context.close();
} finally {
  await browser.close();
}
