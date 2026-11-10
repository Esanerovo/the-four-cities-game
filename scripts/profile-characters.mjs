import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    await page.clock.setFixedTime(new Date('2026-10-16T12:00:00+01:00'));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(2500);
    for (const district of [false, true]) {
      if (district) {
        await page.locator('#warri-button').click();
        await page.locator('#warri-panel').waitFor();
        await page.waitForTimeout(1200);
        await page.locator('#warri-destination').selectOption('1');
        await page.locator('#warri-walk').click();
      }
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.start');
      const timings = await page.evaluate(
        () =>
          new Promise((resolve) => {
            let start = 0,
              last = 0;
            const frames = [];
            function frame(t) {
              if (!start) start = t;
              if (last) frames.push(t - last);
              last = t;
              if (t - start < 4000) window.requestAnimationFrame(frame);
              else {
                const sorted = [...frames].sort((a, b) => a - b);
                resolve({
                  frames: frames.length,
                  fps: 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length),
                  p95Ms: sorted[Math.floor(sorted.length * 0.95)],
                  over33Ms: frames.filter((n) => n > 33.5).length,
                });
              }
            }
            window.requestAnimationFrame(frame);
          }),
      );
      const { profile } = await cdp.send('Profiler.stop');
      await cdp.send('Profiler.disable');
      const top = profile.nodes
        .filter((n) => n.hitCount)
        .sort((a, b) => b.hitCount - a.hitCount)
        .slice(0, 15)
        .map((n) => ({
          name: n.callFrame.functionName,
          url: n.callFrame.url.split('/').slice(-2).join('/'),
          samples: n.hitCount,
        }));
      results.push({ mobile, district, ...timings, top });
      console.log(JSON.stringify(results.at(-1)));
      await cdp.detach();
    }
    await page.close();
  }
  await mkdir('artifacts', { recursive: true });
  await writeFile(
    'artifacts/character-performance-' + (process.env.PERF_LABEL ?? 'before') + '.json',
    JSON.stringify(
      {
        environment: 'Headless Edge, this computer; emulation is not physical-phone performance',
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
