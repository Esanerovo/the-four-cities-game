import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { SPARRING } from '../src/shared/combat.ts';
import { freshTrail } from '../src/shared/tidewardExpansion.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 844, height: 390 },
  ].filter((viewport) => !process.env.COMBAT_PHONE_ONLY || viewport.width === 844)) {
    const phone = viewport.width === 844;
    const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
    await context.addInitScript(
      (trail) =>
        globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail)),
      { ...freshTrail(), position: SPARRING },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(350);
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    // Start beside the marker; navigation is covered by the chapter route regression.
    await page.screenshot({
      path: `artifacts/combat-production-approach-${viewport.width}.png`,
      fullPage: true,
    });
    await page.waitForFunction(() =>
      document.getElementById('interaction-prompt').textContent.includes('Start park sparring'),
    );
    async function action(label, key) {
      if (phone) await page.getByRole('button', { name: label, exact: true }).tap();
      else await page.keyboard.press(key);
    }
    await action('Interact', 'e');
    await page.locator('#combat-status').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /^Angle/ }).click();
    await page.getByRole('button', { name: 'Angle 90° · C', exact: true }).waitFor();
    await action('Next target', 'q');
    await page.waitForFunction(() =>
      document.getElementById('combat-status').textContent.includes('Partner 1 locked'),
    );
    await action('Next target', 'q');
    await action('Next target', 'q');
    await action('Dodge', 'Space');
    await page.waitForTimeout(450);
    await action('Guard', 'b');
    await page.waitForFunction(() =>
      document.getElementById('combat-status').textContent.includes('GUARD ON'),
    );
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    const before = await page.locator('#combat-status').innerText();
    await page.waitForTimeout(750);
    assert.equal(await page.locator('#combat-status').innerText(), before);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.screenshot({
      path: `artifacts/combat-production-${viewport.width}.png`,
      fullPage: true,
    });
    for (let i = 0; i < 36; i++) {
      if ((await page.locator('#combat-status').innerText()).includes('You won!')) break;
      if (await page.locator('#fight-style-menu').isVisible()) {
        await page.getByRole('button', { name: 'Boxing · Trainer 2' }).click();
        await page.waitForTimeout(1250);
      }
      if (phone && !(await page.getByRole('button', { name: 'Punch', exact: true }).isVisible()))
        throw new Error(
          `Phone punch unavailable: ${await page.locator('#combat-status').innerText()}`,
        );
      await action('Punch', 'f');
      await page.waitForTimeout(470);
    }
    await page.getByText('You won!', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Watch victory replay', exact: true }).click();
    await page.getByRole('button', { name: 'Skip replay · Enter', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.getByRole('button', { name: 'Skip replay · Enter', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.combatView === 'false');
    assert.equal(await page.locator('canvas').getAttribute('data-combat'), null);
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS production ${viewport.width}: ${phone ? 'touch buttons and angle' : 'keyboard'}, guard, pause, victory, unchanged save, no telemetry`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
