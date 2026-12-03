import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
const position = process.env.PROFILE_CORE ? { x: 760, y: 60 } : { x: -2700, y: -750 };
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript((position) => {
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position,
        }),
      );
    }, position);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden', timeout: 60000 });
    assert.equal(await page.locator('#rotate-device').isVisible(), false);
    assert.equal(await page.locator('#game canvas').first().isVisible(), true);
    await page.waitForTimeout(1000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
    const intervals = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const values = [];
          const start = globalThis.performance.now();
          let previous = start;
          const sample = (now) => {
            if (now - start >= 4000) return resolve(values);
            values.push(now - previous);
            previous = now;
            globalThis.requestAnimationFrame(sample);
          };
          globalThis.requestAnimationFrame(sample);
        }),
    );
    const settled = intervals.slice(2).sort((a, b) => a - b);
    assert.ok(settled.length > 100, 'Gameplay did not produce enough frames to profile');
    const { profile } = await cdp.send('Profiler.stop');
    await cdp.send('Profiler.disable');
    await cdp.detach();
    const average = settled.reduce((sum, value) => sum + value, 0) / settled.length;
    results.push({
      device: phone ? 'phone-sized Edge emulation' : 'desktop Edge',
      sampleFrames: settled.length,
      averageFps: Math.round((1000 / average) * 10) / 10,
      p95FrameMs: Math.round(settled[Math.floor(settled.length * 0.95)] * 10) / 10,
      over33ms: settled.filter((value) => value > 33).length,
      top: profile.nodes
        .filter((node) => node.hitCount)
        .sort((a, b) => b.hitCount - a.hitCount)
        .slice(0, 8)
        .map((node) => ({ name: node.callFrame.functionName, samples: node.hitCount })),
    });
    assert.deepEqual(errors, [], 'Game page reported a JavaScript error');
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  `artifacts/city-people-performance-${process.env.PROFILE_CORE ? 'core' : 'market'}.json`,
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
