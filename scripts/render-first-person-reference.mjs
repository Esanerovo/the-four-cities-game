import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { chromium } from 'playwright';

const source = new URL(
  '../art/first-person-camera-2026-10-21/first-person-reference.html',
  import.meta.url,
);
const directory = 'art/first-person-camera-2026-10-21';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  });
  await page.setContent(await readFile(source, 'utf8'));
  await page.screenshot({ path: `${directory}/first-person-walk.png` });
  await page.locator('body').evaluate((body) => body.classList.add('talk'));
  await page.screenshot({ path: `${directory}/first-person-interaction.png` });
} finally {
  await browser.close();
}
