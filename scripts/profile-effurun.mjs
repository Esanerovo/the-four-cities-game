import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    await page.clock.setFixedTime(new Date('2026-10-17T12:00:00+01:00'));
    await page.goto('http://127.0.0.1:5173');
    await page.locator('#start-effurun').click();
    await page.waitForTimeout(2500);
    for (const place of ['home', 'market']) {
      if (place === 'market') {
        await page.locator('#warri-destination').selectOption('4');
        await page.locator('#warri-shuttle').click();
        await page.waitForFunction(
          () => JSON.parse(document.querySelector('canvas').dataset.warri).riding,
        );
        await page.waitForFunction(
          () => !JSON.parse(document.querySelector('canvas').dataset.warri).queue.length,
          null,
          { timeout: 90000 },
        );
        await page.waitForTimeout(1200);
      }
      const sample = await page.evaluate(
        () =>
          new Promise((resolve) => {
            let start = 0,
              last = 0;
            const frames = [];
            const frame = (t) => {
              if (!start) start = t;
              if (last) frames.push(t - last);
              last = t;
              if (t - start < 4000) window.requestAnimationFrame(frame);
              else {
                const sorted = [...frames].sort((a, b) => a - b);
                resolve({
                  fps: 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length),
                  p95Ms: sorted[Math.floor(sorted.length * 0.95)],
                  over33Ms: frames.filter((n) => n > 33.5).length,
                  world: JSON.parse(document.querySelector('canvas').dataset.warri),
                });
              }
            };
            window.requestAnimationFrame(frame);
          }),
      );
      const { world, ...timings } = sample;
      results.push({
        mobile,
        place,
        ...timings,
        sections: world.sections,
        visiblePeople: world.visiblePeople,
        visibleFrontages: world.frontages,
      });
      console.log(JSON.stringify(results.at(-1)));
    }
    await page.close();
  }
  await writeFile(
    'artifacts/effurun-performance.json',
    JSON.stringify(
      {
        environment:
          'Sequential four-second settled headless Edge samples on this computer; phone-sized browser is not a physical phone.',
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
