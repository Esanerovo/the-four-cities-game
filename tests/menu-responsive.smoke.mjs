import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const scenario of [
    { name: 'desktop', viewport: { width: 1440, height: 900 }, mobile: false },
    { name: 'portrait phone', viewport: { width: 390, height: 844 }, mobile: true },
    { name: 'landscape phone', viewport: { width: 844, height: 390 }, mobile: true },
  ]) {
    const context = await browser.newContext({
      viewport: scenario.viewport,
      isMobile: scenario.mobile,
      hasTouch: scenario.mobile,
      deviceScaleFactor: scenario.mobile ? 2 : 1,
    });
    await context.addInitScript(() => {
      window.__menuNotes = 0;
      const original = window.AudioContext.prototype.createOscillator;
      window.AudioContext.prototype.createOscillator = function () {
        window.__menuNotes++;
        return original.call(this);
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).waitFor();
    const before = await page.evaluate(() => {
      const host = document.querySelector('#game');
      const canvas = host.querySelector('canvas');
      const modal = document.querySelector('#overlay .modal');
      const overlay = document.querySelector('#overlay');
      const target = document.querySelector('#continue-button');
      return {
        canvas: [canvas.width, canvas.height],
        host: [host.clientWidth, host.clientHeight],
        modal: modal.getBoundingClientRect().toJSON(),
        overlay: overlay.getBoundingClientRect().toJSON(),
        buttonHeight: target.getBoundingClientRect().height,
        notes: window.__menuNotes,
      };
    });
    assert.deepEqual(before.canvas, before.host, scenario.name + ' canvas tracks host');
    assert.equal(before.notes, 0, scenario.name + ' waits for gesture');
    assert.ok(before.buttonHeight >= 44, scenario.name + ' touch target');
    assert.ok(before.modal.height <= before.overlay.height + 1, scenario.name + ' menu fits');
    if (scenario.mobile && scenario.viewport.height > scenario.viewport.width) {
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      await page.setViewportSize({ width: 844, height: 390 });
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: 'Sound on · Mute' }).click();
    assert.equal(await page.locator('#menu-audio-toggle').getAttribute('aria-pressed'), 'false');
    const mutedNotes = await page.evaluate(() => window.__menuNotes);
    await page.waitForTimeout(520);
    assert.equal(
      await page.evaluate(() => window.__menuNotes),
      mutedNotes,
      scenario.name + ' mute stops loop',
    );
    await page.getByRole('button', { name: 'Sound off · Turn on' }).click();
    assert.equal(await page.locator('#menu-audio-toggle').getAttribute('aria-pressed'), 'true');
    assert.ok(await page.evaluate(() => window.__menuNotes > 0), scenario.name + ' sound resumes');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    const after = await page.evaluate(() => window.__menuNotes);
    assert.ok(after > 0, scenario.name + ' first gesture unlocks original cues');
    await page.waitForTimeout(900);
    const settled = await page.evaluate(() => window.__menuNotes);
    assert.equal(settled, after, scenario.name + ' menu loop stops on entry');
    if (!scenario.mobile) {
      const movingFrames = await page.evaluate(async () => {
        const poses = new Map();
        for (let sample = 0; sample < 24; sample++) {
          for (const entry of document
            .querySelector('canvas')
            .dataset.npcVisualFrames?.split(',') ?? []) {
            const [id, mode, pose] = entry.split(':');
            if (mode !== 'walk') continue;
            if (!poses.has(id)) poses.set(id, new Set());
            poses.get(id).add(pose);
          }
          await new Promise((resolve) => window.setTimeout(resolve, 170));
        }
        return [...poses.values()].some((frames) => frames.has('1') && frames.has('2'));
      });
      assert.ok(movingFrames, 'a real moving NPC cycles both painted walk frames');
    }
    assert.deepEqual(errors, [], scenario.name + ' browser errors');
    console.log(
      `PASS: ${scenario.name} centered canvas, reachable menu, gesture audio, clean transition`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
