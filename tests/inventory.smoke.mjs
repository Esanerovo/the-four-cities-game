import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { freshLife } from '../src/shared/lifeSim.ts';
import { freshGymProgress } from '../src/shared/gymProgress.ts';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5176/';
const safari = Boolean(process.env.INVENTORY_WEBKIT);
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ channel: 'msedge', headless: true });
const lifeKey = 'fourcities.life.v1';
const storyKey = 'fourcities.story.v1';
const story = [
  'begin_chapter',
  'meet_malik',
  'ask_malik_questions',
  'learn_vehicle',
  'take_vehicle_note',
  'take_delivery_record',
  'check_motor_shift',
  'check_market_notice',
  'check_freight_duplicate',
  'check_dock_route',
  'witness_open',
  'inspect_meridian',
].reduce(reduceStory, freshStory());
const gym = freshGymProgress();
gym.completed.boxing = 1;
gym.rewardClaimed.boxing = true;
await mkdir('artifacts', { recursive: true });
try {
  for (const mobile of safari ? [true] : [false, true]) {
    const viewport = mobile ? { width: 667, height: 250 } : { width: 1280, height: 800 };
    const page = await browser.newPage({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: mobile ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.setDefaultTimeout(90000);
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await page.addInitScript(
      (saves) => {
        for (const [key, value] of Object.entries(saves)) {
          if (!window.localStorage.getItem(key))
            window.localStorage.setItem(key, JSON.stringify(value));
        }
        const pad = {
          id: 'Standard controller',
          connected: true,
          index: 0,
          mapping: 'standard',
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
        };
        Object.defineProperty(window.navigator, 'getGamepads', { value: () => [pad] });
      },
      {
        [lifeKey]: { ...freshLife(), money: 1260, snacks: 2, copies: 4 },
        [storyKey]: story,
        'fourcities.gym.v1': gym,
      },
    );
    const button = (name) => page.getByRole('button', { name, exact: true });
    const press = async (locator) => (mobile ? locator.tap() : locator.click());
    const saved = (key) =>
      page.evaluate((key) => JSON.parse(window.localStorage.getItem(key)), key);
    const panel = page.locator('#cinematic-pause[data-pause-view="inventory"]');
    const focus = async (selector) => {
      try {
        await page.waitForFunction(
          (selector) => document.activeElement?.matches(selector),
          selector,
          { timeout: 8000 },
        );
      } catch {
        assert.fail(
          'Expected focus on ' +
            selector +
            ', found ' +
            (await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 130))),
        );
      }
    };
    const inside = async (selector) => {
      const b = await page.locator(selector).boundingBox();
      assert.ok(
        b &&
          b.width > 0 &&
          b.height > 0 &&
          b.x >= -1 &&
          b.y >= -1 &&
          b.x + b.width <= viewport.width + 1 &&
          b.y + b.height <= viewport.height + 1,
        selector + ' ' + JSON.stringify(b),
      );
    };
    const open = async () => {
      await press(page.locator('#pause-button'));
      await press(button('Inventory'));
      await panel.waitFor();
      await inside('#pause-back');
    };
    const capture = async (name) =>
      page.screenshot({
        path: `artifacts/inventory-${safari ? 'webkit' : 'edge'}-${viewport.width}-${name}.png`,
        animations: 'disabled',
      });
    const freeze = () =>
      page.locator('canvas').evaluate((canvas) => {
        const d = canvas.dataset;
        return [
          d.cityCamera,
          d.playerX,
          d.playerY,
          d.worldMinutes,
          d.residentPositions,
          d.transportVehicles,
          d.vehiclePhysics,
          d.npcStates,
        ];
      });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await press(page.getByRole('button', { name: 'Enter the neighborhood' }));
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    const beforeStory = await saved(storyKey);
    await open();
    const before = await freeze();
    if (await page.locator('script[src*="/@vite/client"]').count())
      assert.ok(
        before.every((value) => value !== undefined),
        'live development telemetry',
      );
    await inside('.inv-grid');
    await inside('.inv-details');
    await inside('.inv-action');
    assert.ok(
      await panel.locator('.inv-card').evaluateAll((cards) =>
        cards.every((card) => {
          const name = card.querySelector('.inv-name').getBoundingClientRect();
          const box = card.getBoundingClientRect();
          return name.bottom <= box.bottom + 1 && name.top >= box.top - 1;
        }),
      ),
      'item labels fit inside the cards',
    );
    assert.equal(await panel.locator('.inv-wallet strong').innerText(), '₦1,260');
    assert.equal(await panel.locator('[data-item="snack"] .inv-count').textContent(), '×2');
    assert.equal(await panel.locator('[data-item="copies"] .inv-count').textContent(), '×4');
    await capture('all');
    await press(button('Evidence'));
    await press(page.locator('[data-item="warri-vehicle_note"]'));
    assert.match(await panel.locator('.inv-details').innerText(), /unsigned/);
    assert.equal(await panel.locator('.inv-action').count(), 0);
    await capture('evidence');
    if (mobile) {
      assert.equal(
        await panel
          .locator('.inv-tab')
          .first()
          .evaluate((el) => window.getComputedStyle(el).transitionDuration),
        '0s',
      );
      for (const selector of ['.inv-grid', '.inv-details']) {
        assert.ok(
          await page.locator(selector).evaluate((el) => {
            el.scrollTop = el.scrollHeight;
            return el.scrollTop > 0;
          }),
          selector,
        );
      }
      await inside('#pause-back');
    }
    await press(button('Badges'));
    assert.equal(await panel.locator('.inv-card').count(), 1);
    assert.match(await panel.locator('.inv-details').innerText(), /Iron Quay boxing badge/);
    await press(button('Carried'));
    assert.equal(await panel.locator('.inv-card').count(), 2);
    assert.deepEqual(await freeze(), before, 'inventory remained paused');
    await page.keyboard.press('Escape');
    await focus('button[data-pause-view="inventory"]');
    assert.deepEqual(await freeze(), before, 'Back preserved simulation');
    console.log(viewport.width, 'PASS live counts, evidence, badge, layout, pause and focus');
    if (!mobile) {
      await page.keyboard.press('Enter');
      await focus('.inv-tab[aria-label="All"]');
      await page.keyboard.press('ArrowDown');
      await focus('[data-item="snack"]');
      await page.keyboard.press('ArrowRight');
      await focus('[data-item="copies"]');
      await page.keyboard.press('ArrowDown');
      await focus('[data-item="warri-vehicle_note"]');
      await page.keyboard.press('ArrowLeft');
      await focus('[data-item="warri-malik_rumor"]');
      await page.keyboard.press('ArrowRight');
      await focus('[data-item="warri-vehicle_note"]');
      await page.keyboard.press('ArrowUp');
      await focus('[data-item="copies"]');
      const pad = async (index, expected) => {
        await page.evaluate((i) => {
          window.navigator.getGamepads()[0].buttons[i].pressed = true;
        }, index);
        await focus(expected);
        await page.evaluate((i) => {
          window.navigator.getGamepads()[0].buttons[i].pressed = false;
        }, index);
        await page.waitForTimeout(140);
      };
      await pad(14, '[data-item="snack"]');
      await pad(0, '.inv-action');
      await pad(1, 'button[data-pause-view="inventory"]');
      console.log('PASS 2D arrows, controller direction, confirm and back');
    }
    await press(button('Inventory'));
    await press(page.locator('[data-item="snack"]'));
    // Two activations in a single event turn must still queue just one service.
    await panel.locator('.inv-action').evaluate((button) => {
      button.addEventListener('click', () => button.click(), { once: true });
    });
    await press(panel.locator('.inv-action'));
    const waitCount = async (key, amount) => {
      await page.locator('#overlay').waitFor({ state: 'hidden' });
      await page.waitForFunction(
        ({ lifeKey, key, amount }) =>
          JSON.parse(window.localStorage.getItem(lifeKey))[key] === amount,
        { lifeKey, key, amount },
      );
    };
    await waitCount('snacks', 1);
    await open();
    assert.equal(await panel.locator('[data-item="snack"] .inv-count').textContent(), '×1');
    await press(page.locator('[data-item="copies"]'));
    await inside('.inv-action');
    await press(panel.locator('.inv-action'));
    await waitCount('copies', 0);
    await open();
    assert.equal(await panel.locator('[data-item="copies"]').count(), 0);
    assert.equal(await panel.locator('[data-item="snack"] .inv-count').textContent(), '×1');
    assert.equal(await panel.locator('[data-item="warri-vehicle_note"]').count(), 1);
    assert.deepEqual(await saved(storyKey), beforeStory);
    assert.equal((await saved(lifeKey)).money, 1260);
    await press(button('Back'));
    await focus('button[data-pause-view="inventory"]');
    console.log(
      viewport.width,
      'PASS timed consumption, recycling, fresh state, evidence preserved',
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await press(page.getByRole('button', { name: /Free Roam/ }));
    await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
    await open();
    assert.match(await panel.innerText(), /Story mode/);
    assert.equal(await panel.locator('.inv-wallet,.inv-card,.inv-action').count(), 0);
    await focus('#pause-back');
    await press(button('Back'));
    await focus('button[data-pause-view="inventory"]');
    await press(button('Resume Game'));
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    assert.equal((await saved(lifeKey)).snacks, 1);
    assert.deepEqual(errors, []);
    console.log(viewport.width, 'PASS Free Roam isolation, focus and resume');
    await page.close();
  }
} finally {
  await browser.close();
}
