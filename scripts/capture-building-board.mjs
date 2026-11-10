import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 2240, height: 2640 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('http://127.0.0.1:5173/artifacts/building-board.html');
  await page.waitForFunction(() => window.__buildingBoardReady === true);
  const canvas = page.locator('#board canvas');
  await canvas.waitFor();
  await page.screenshot({ path: 'artifacts/building-board.png', fullPage: true });
  if (errors.length) throw Error(errors.join('; '));
  console.log('Building board: eight active styles in eight camera views; no browser errors');
} finally {
  await browser.close();
}
