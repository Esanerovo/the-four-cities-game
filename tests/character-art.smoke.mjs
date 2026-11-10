import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width !== 1024 });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    if (!process.env.GAME_URL) {
      await page.waitForFunction(() =>
        document
          .querySelector('canvas')
          .dataset.characterFrames?.includes('tega:directional-tega:tega-1-0'),
      );
      const frames = await page.locator('canvas').getAttribute('data-character-frames');
      for (const id of ['tega', 'malik', 'boma', 'amara', 'kemi', 'ifeoma'])
        assert.match(frames, new RegExp(id + ':directional-' + id + ':' + id + '-[0-7]-0'));
      const residents = await page.locator('canvas').getAttribute('data-resident-frames');
      assert.equal(residents.split(',').length, 10);
      for (const frame of residents.split(','))
        assert.match(frame, /^[a-z_]+:directional-[a-z_]+:[a-z_]+-[0-7]-[0-2]$/);
      await page.keyboard.down('d');
      await page.waitForFunction(() =>
        /tega:directional-tega:tega-[0-7]-[12]/.test(
          document.querySelector('canvas').dataset.characterFrames,
        ),
      );
      await page.keyboard.up('d');
    }
    await page.screenshot({ path: `artifacts/characters-world-${viewport.width}.png` });
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    assert.equal(await page.locator('.story-cast .character-portrait').count(), 9);
    assert.equal(await page.locator('.resident-cast .character-portrait').count(), 10);
    for (const image of await page.locator('.character-cast .character-portrait').all()) {
      await image.scrollIntoViewIfNeeded();
      assert.ok(await image.getAttribute('aria-label'));
      assert.equal(
        await image.evaluate(async (element) => {
          const source = window.getComputedStyle(element).backgroundImage.slice(5, -2),
            image = new window.Image();
          image.src = source;
          await image.decode();
          return image.naturalWidth;
        }),
        1536,
      );
    }
    await page.locator('.resident-cast').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `artifacts/characters-journal-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS: six story actors, ten resident sprites, nineteen portraits and layout ${viewport.width}×${viewport.height}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
