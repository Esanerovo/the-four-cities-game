import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pathToFileURL(resolve('artifacts/scale-board.html')).href);
  await page.locator('.tile img').first().waitFor({ state: 'visible' });
  const broken = await page
    .locator('.tile img')
    .evaluateAll(
      (images) => images.filter((image) => !image.complete || image.naturalWidth === 0).length,
    );
  if (broken || errors.length) throw Error(`${broken} broken atlas images; ${errors.join('; ')}`);
  await page.screenshot({ path: 'artifacts/scale-board.png', fullPage: true });
  console.log(`Scale board: ${await page.locator('.tile').count()} actual atlas frames visible`);
} finally {
  await browser.close();
}
