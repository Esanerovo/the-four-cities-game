import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const reduced of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    await p.goto('http://127.0.0.1:5173');
    await p.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await p.locator('#warri-button').click();
    await p.waitForFunction(() => document.querySelector('canvas').dataset.warri);
    const frame = () => p.locator('canvas').evaluate((c) => JSON.parse(c.dataset.warri).frame);
    await p.locator('#warri-destination').selectOption('1');
    await p.locator('#warri-walk').click();
    for (const running of [false, true]) {
      if (running) await p.locator('#touch-run').tap();
      const seen = new Set();
      for (let i = 0; i < 65; i++) {
        await p.waitForTimeout(25);
        const f = await frame();
        if (f.startsWith(running ? 'tega-run-' : 'tega-walk-'))
          seen.add(Number(f.split('-').at(-1)));
      }
      if (reduced) {
        assert.equal(seen.size, 0);
        assert.match(await frame(), /^tega-\d-0$/);
      } else
        assert.deepEqual(
          [...seen].sort(),
          Array.from({ length: running ? 6 : 8 }, (_, i) => i),
        );
    }
    await p.locator('#warri-cancel').click();
    await p.waitForTimeout(100);
    assert.match(await frame(), /^tega-\d-0$/);
    await p.locator('#pause-button').click();
    const held = await frame();
    await p.waitForTimeout(250);
    assert.equal(await frame(), held);
    console.log('PASS Warri walk/run clock, phone Run, idle/pause; reduced motion:', reduced);
    await p.close();
  }
} finally {
  await browser.close();
}
