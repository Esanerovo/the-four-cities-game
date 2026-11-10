import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Install before navigation so Phaser's elapsed time and telemetry never jump backwards.
  await page.clock.install({ time: new Date('2026-10-17T12:00:00+01:00') });
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.cityCamera);
  await page.waitForTimeout(2000);
  for (const running of [false, true]) {
    if (running) await page.keyboard.down('Shift');
    const key = running ? 'w' : 's';
    await page.keyboard.down(key);
    const seen = new Set(),
      count = running ? 6 : 8,
      prefix = running ? 'tega-run-' : 'tega-walk-';
    for (let sample = 0; sample < 140 && seen.size < count; sample++) {
      await page.clock.runFor(20);
      const value = await page
        .locator('canvas')
        .evaluate(
          (canvas) =>
            JSON.parse(canvas.dataset.cityCamera).frames.find((actor) => actor.id === 'tega').frame,
        );
      if (value.startsWith(prefix)) seen.add(Number(value.split('-').at(-1)));
    }
    const phases = [...seen].sort();
    await page.keyboard.up(key);
    if (running) await page.keyboard.up('Shift');
    await page.clock.runFor(40);
    assert.deepEqual(
      phases,
      Array.from({ length: count }, (_, i) => i),
    );
    await page.waitForFunction(() =>
      JSON.parse(document.querySelector('canvas').dataset.cityCamera)
        .frames.find((a) => a.id === 'tega')
        .frame.endsWith('-0'),
    );
  }
  await page.keyboard.down('s');
  await page.clock.runFor(120);
  await page.waitForFunction(() =>
    JSON.parse(document.querySelector('canvas').dataset.cityCamera)
      .frames.find((a) => a.id === 'tega')
      .frame.startsWith('tega-walk-'),
  );
  await page.getByRole('button', { name: 'Pause', exact: false }).click();
  await page.keyboard.up('s');
  const frame = () =>
    page
      .locator('canvas')
      .evaluate((c) => JSON.parse(c.dataset.cityCamera).frames.find((a) => a.id === 'tega').frame);
  const paused = await frame();
  await page.waitForTimeout(250);
  assert.equal(await frame(), paused);
  await page.getByRole('button', { name: 'Continue exploring' }).click();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas').dataset.cityCamera)
        .frames.find((a) => a.id === 'tega')
        .frame.startsWith('tega-') &&
      !JSON.parse(document.querySelector('canvas').dataset.cityCamera)
        .frames.find((a) => a.id === 'tega')
        .frame.startsWith('tega-walk'),
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS actual city walk: all eight walk and six dedicated run phases, idle on stop and pause freezes the frame',
  );
} finally {
  await browser.close();
}
