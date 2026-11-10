import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of [1024, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 568 : 800 },
      hasTouch: width === 320,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-10-16T12:00:00+01:00'));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.civilianReactions);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `artifacts/premium-street-${width}.png` });
    await page.locator('#city-camera-controls summary').click();
    for (let turn = 1; turn <= 8; turn++) {
      await page.getByRole('button', { name: 'Rotate city right', exact: true }).click();
      await page.waitForFunction((turn) => {
        const s = JSON.parse(document.querySelector('canvas').dataset.cityCamera);
        return (
          s.angle === (turn % 8) * 45 &&
          s.buildingCount === 7 &&
          s.paintedVehicles.length === 5 &&
          s.paintedVehicles.every((frame) => /^(minibus|taxi|keke|car|van)-[0-7]$/.test(frame))
        );
      }, turn);
    }
    await page.getByRole('button', { name: 'City view', exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `artifacts/premium-city-overview-${width}.png` });
    await page.getByRole('button', { name: 'Reset view', exact: true }).click();
    await page.locator('#city-camera-controls summary').click();
    const read = () =>
      page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.civilianReactions));
    const combat = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.combat));
    async function travel(key, axis, target, sign) {
      await groundDown(page, key);
      try {
        await page.waitForFunction(
          ({ axis, target, sign }) =>
            sign * Number(document.querySelector('canvas').dataset['player' + axis]) >=
            sign * target,
          { axis, target, sign },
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
    await page.getByRole('button', { name: 'Interact', exact: true }).click();
    await page.waitForFunction(() =>
      JSON.parse(document.querySelector('canvas').dataset.civilianReactions).some(
        (n) => n.reaction !== 'calm',
      ),
    );
    const reacted = (await read()).filter((n) => n.reaction !== 'calm');
    assert.ok(reacted.length);
    assert.equal((await combat()).opponents.length, 2, 'civilians do not become attack targets');
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(120);
    const frozen = await read();
    await page.waitForTimeout(250);
    assert.deepEqual(await read(), frozen);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    for (let punch = 1; punch <= 3; punch++) {
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.combat).cooldown === 0,
      );
      await page
        .getByRole('button', { name: 'Punch', exact: true })
        .count()
        .then(async (n) => {
          if (n && width === 320)
            await page.getByRole('button', { name: 'Punch', exact: true }).tap();
          else await page.keyboard.press('f');
        });
      await page.waitForFunction((p) => {
        const c = JSON.parse(document.querySelector('canvas').dataset.combat);
        return c.combo === p || (p === 3 && c.choosingStyle);
      }, punch);
    }
    assert.ok((await combat()).opponents.some((p) => p.health < 60));
    await page.screenshot({ path: `artifacts/premium-fight-${width}.png` });
    if (await page.locator('#fight-style-menu').isVisible())
      await page.getByRole('button', { name: 'Finish training', exact: true }).click();
    else if (width === 320)
      await page.getByRole('button', { name: 'End fight', exact: true }).tap();
    else await page.keyboard.press('e');
    await page.waitForFunction(
      () => !JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas').dataset.civilianReactions).every(
          (n) => n.reaction === 'calm',
        ),
      null,
      { timeout: 25000 },
    );
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    await page.clock.setFixedTime(new Date('2026-10-16T22:00:00+01:00'));
    await page.waitForFunction(
      () => Number(document.querySelector('canvas').dataset.nightAmount) > 0.7,
    );
    await page.screenshot({ path: `artifacts/premium-night-${width}.png` });
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).recovery === 0,
    );
    await page.keyboard.press('e');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
    );
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(
      () =>
        !JSON.parse(document.querySelector('canvas').dataset.combat).active &&
        JSON.parse(document.querySelector('canvas').dataset.civilianReactions).every(
          (n) => n.reaction === 'calm',
        ),
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS premium/reactive ${width}: city/night, nearby civilians react/pause/return, two fighter targets, three-hit combo and unchanged save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
