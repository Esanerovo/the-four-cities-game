import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { GYM } from '../src/shared/gymLayout.ts';
import { SPARRING, COMBAT } from '../src/shared/combat.ts';
import { freshTrail } from '../src/shared/tidewardExpansion.ts';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 667, height: 250 } : { width: 1280, height: 800 };
    const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.setDefaultTimeout(75000);
    // Expose the real scene only in this test's intercepted Vite response.
    await page.route('**/src/main.ts*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()) + '\nwindow.testGame = game;\n',
      });
    });
    await page.addInitScript(
      (trail) => {
        window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { ...freshTrail(), position: { x: 1100, y: 1970 } },
    );
    await page.goto(url);
    const start = page.getByRole('button', { name: 'Enter the neighborhood' });
    if (mobile) await start.tap();
    else await start.click();
    await page.waitForFunction(
      () => document.querySelector('canvas')?.dataset.characterVehicleBodies,
    );
    const street = await page.evaluate(() => {
      const scene = window.testGame.scene.getScene('Neighborhood');
      const view = scene.cityView;
      const { dust } = view.characterEffects;
      const player = scene.player;
      const sprite = view.actors.find((actor) => actor.model === player).sprite;
      const radius = player.body.radius;
      const bus = scene.vehiclePhysics.vehicles.get('core:minibus').body;
      const startX = player.x;
      const step = (running) => {
        player.moveAnalog(running ? 1 : 0, running ? 0.5 : 0, running, 1000 / 60);
        scene.physics.world.singleStep();
        player.animate(1000 / 60, false);
        view.update(1000 / 60, false, false, 0, scene.motionPreference.matches);
      };
      for (let i = 0; i < 24; i++) step(true);
      const live = dust.getAliveParticleCount();
      const height = sprite.displayHeight;
      step(false);
      const stop = sprite.displayHeight / height;
      for (let i = 0; i < 9; i++) step(false);
      const idle = player.body.velocity.length() === 0 && sprite.displayHeight === height;
      for (let i = 0; i < 65; i++) step(true);
      const blocked =
        player.x > startX + 30 &&
        player.body.right <= bus.body.left + 0.1 &&
        Math.abs(player.y - bus.y) < bus.body.height / 2;
      dust.emitParticleAt(1, 1, 48);
      const capped = [dust.getAliveParticleCount(), dust.getParticleCount()];
      scene.phone.open();
      const phone = scene.phone.isOpen && !scene.paused && !dust.getAliveParticleCount();
      scene.phone.close(true);
      view.beginLook();
      for (let i = 0; i < 16; i++) {
        view.dragLook(Math.PI / 8);
        view.updateOrbit(16, false, false);
        scene.mobileHUD.update(
          10000 + i * 50,
          player.x,
          player.y,
          view.angle,
          null,
          '',
          null,
          view.screenRotation,
        );
        if (scene.uiCamera.rotation !== 0 || scene.uiCamera.zoom !== 1) throw Error('rotated UI');
      }
      view.endLook();
      view.updateOrbit(50, false, false);
      return {
        live,
        stop,
        idle,
        blocked,
        capped,
        phone,
        angle: view.screenRotation,
        anchored: sprite.originY === 1 && player.body.radius === radius && player.scale === 1,
      };
    });
    console.log(viewport.width, 'street', street);
    assert.ok(street.live > 0 && Math.abs(street.stop - 0.97) < 0.001);
    assert.ok(street.idle && street.blocked && street.anchored && street.phone);
    assert.deepEqual(street.capped, [24, 24]);
    assert.equal(street.angle, 0);
    if (mobile)
      await page.evaluate(async () => {
        const { updateControlSettings } = await import('/src/client/systems/ControlSettings.ts');
        const scene = window.testGame.scene.getScene('Neighborhood');
        const kick = document.getElementById('mma-kick');
        function check(selector) {
          const bounds = Array.from(document.querySelectorAll(selector))
            .filter((e) => e.getClientRects().length)
            .map((e) => e.getBoundingClientRect());
          if (bounds.length < 5) throw Error('Missing controls ' + selector);
          for (const [index, box] of bounds.entries()) {
            if (
              box.width < 43.9 ||
              box.height < 43.9 ||
              box.bottom > window.innerHeight ||
              box.top < 0 ||
              box.left < 0 ||
              box.right > window.innerWidth
            )
              throw Error('Touch target size or position ' + JSON.stringify(box));
            if (
              bounds
                .slice(index + 1)
                .some(
                  (b) =>
                    box.left < b.right &&
                    box.right > b.left &&
                    box.top < b.bottom &&
                    box.bottom > b.top,
                )
            )
              throw Error('Touch controls overlap ' + selector);
          }
        }
        window.checkTouchLayout = check;
        for (const leftHanded of [true, false])
          for (const controlSize of [0.85, 1.2]) {
            updateControlSettings({ leftHanded, controlSize, textSize: 'extra' });
            scene.touch.setDriving(true);
            check('#thumbstick,.touch-actions button');
            scene.touch.setDriving(false);
            scene.touch.setCombat(true, false);
            kick.hidden = false;
            check('#thumbstick,.touch-actions button,#mma-kick');
            kick.hidden = true;
            scene.touch.setCombat(false, false);
          }
        updateControlSettings({ leftHanded: false, controlSize: 1, textSize: 'standard' });
      });

    const park = await page.evaluate(
      ({ point, rules }) => {
        const s = window.testGame.scene.getScene('Neighborhood');
        const c = s.combat;
        const camera = s.combatCamera;
        s.player.stopMotion();
        s.player.body.reset(point.x, point.y);
        const tick = (dt) => {
          c.tick(dt, false, false);
          camera.update(dt, false, c, 0, s.motionPreference.matches || s.phone.isOpen);
        };
        const start = () => c.interact(c.targets()[0]);
        start();
        c.attack(false, false);
        tick(1);
        const health = c.partners[0].health;
        const frame = camera.heldFrame;
        const punch = camera.zoom / camera.zoomState.value;
        tick(30);
        const held = camera.impact.holdPose && frame === camera.heldFrame;
        const cooldown = c.cooldown;
        tick(16);
        const released = !camera.impact.holdPose;
        tick(80);
        const restored = camera.impact.zoom === 1 && !camera.impact.active;
        const reset = () => {
          start();
          tick(1);
          start();
        };
        reset();
        c.partners[0].guardTime = 150;
        c.attack(false, false);
        tick(1);
        const blocked = !camera.impact.active;
        reset();
        c.style = 'mma';
        c.kick(false, false);
        tick(1);
        const kick = camera.impact.active;
        s.ui.show('pause');
        const paused = s.paused && !camera.impact.active && camera.impact.zoom === 1;
        s.ui.close();
        reset();
        c.attack(false, false);
        tick(1);
        s.phone.open();
        const phone = s.phone.isOpen && !camera.impact.active;
        s.phone.close(true);
        reset();
        const opponent = c.partners[0];
        s.player.body.reset(opponent.body.x + 35, opponent.body.y);
        opponent.winding = true;
        tick(1);
        tick(16);
        const incoming = camera.impact.holdPose && camera.impact.weight('player') > 0;
        c.attack(false, false);
        tick(1);
        const accepted =
          opponent.health < rules.enemyHealth &&
          camera.impact.weight('opponent') > 0 &&
          c.cooldown === rules.playerCooldown - 1;
        start();
        tick(1);
        s.player.body.reset(point.x, point.y);
        return {
          incoming,
          accepted,
          cleared: camera.impact.zoom === 1 && !camera.heldFrame,
          damage: rules.enemyHealth - health,
          punch,
          held,
          cooldown,
          released,
          restored,
          blocked,
          kick,
          paused,
          phone,
        };
      },
      { point: SPARRING, rules: COMBAT },
    );
    console.log(viewport.width, 'park', park);
    assert.equal(park.damage, COMBAT.playerDamage);
    assert.equal(park.cooldown, COMBAT.playerCooldown - 31);
    assert.ok(Math.abs(park.punch - 1.035) < 1e-6);
    assert.ok(
      park.held &&
        park.incoming &&
        park.accepted &&
        park.cleared &&
        park.released &&
        park.restored &&
        park.blocked &&
        park.kick &&
        park.paused &&
        park.phone,
    );
    const switched = await page.evaluate(async () => {
      const { updateControlSettings } = await import('/src/client/systems/ControlSettings.ts');
      const s = window.testGame.scene.getScene('Neighborhood');
      const effect = s.cityView.characterEffects;
      effect.dust.setActive(true).emitParticleAt(15, 15, 1);
      const impact = s.combatCamera.impact;
      impact.step(0, 'player', false);
      impact.step(12, null, false);
      const started = impact.holdPose && impact.zoom > 1 && effect.dust.getAliveParticleCount() > 0;
      updateControlSettings({ motion: 'reduce' });
      const cleared =
        !impact.active && impact.zoom === 1 && impact.compression === 0 && !effect.dust.active;
      updateControlSettings({ motion: 'system' });
      return { started, cleared, restored: !s.motionPreference.matches };
    });
    assert.deepEqual(
      switched,
      { started: true, cleared: true, restored: true },
      'Reduce Motion immediately clears live impact, weight and dust',
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await page.evaluate(() => {
      const s = window.testGame.scene.getScene('Neighborhood');
      s.combat.interact(s.combat.targets()[0]);
      s.combat.attack(false, false);
      s.update(s.time.now, 16);
      const skip = !s.combatCamera.impact.active && s.combat.partners[0].health < 60;
      s.combat.interact(s.combat.targets()[0]);
      const sprite = s.cityView.actors.find((actor) => actor.model === s.player).sprite;
      s.keys.d.isDown = true;
      s.keys.shift.isDown = true;
      for (let i = 0; i < 25; i++) {
        s.physics.world.singleStep();
        s.update(s.time.now, 16);
      }
      s.keys.shift.isDown = s.keys.d.isDown = false;
      s.update(s.time.now, 16);
      return (
        skip &&
        s.cityView.characterEffects.dust.getAliveParticleCount() === 0 &&
        sprite.scaleX === sprite.scaleY
      );
    });
    assert.ok(reduced);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate((door) => {
      const s = window.testGame.scene.getScene('Neighborhood');
      s.player.body.reset(door.x, door.y - 42);
      s.enterGym();
    }, GYM.door);
    await page.waitForFunction(() => document.querySelector('canvas').dataset.gym);
    for (const mode of ['boxing', 'mma']) {
      const ring = await page.evaluate(async (mode) => {
        const { updateControlSettings } = await import('/src/client/systems/ControlSettings.ts');
        const scene = window.testGame.scene.getScene('GymInterior');
        scene.startSession(mode);
        if (window.checkTouchLayout) {
          for (const leftHanded of [true, false])
            for (const controlSize of [0.85, 1.2]) {
              updateControlSettings({ leftHanded, controlSize, textSize: 'extra' });
              window.checkTouchLayout(
                '#thumbstick,.gym-mobile-controls button,.touch-actions button',
              );
            }
          updateControlSettings({ leftHanded: false, controlSize: 1, textSize: 'standard' });
        }
        const session = scene.session;
        session.rounds.phase = 'round';
        session.rounds.remainingMs = 30000;
        session.aiMs = 10000;
        session.coach.x = session.player.x + 40;
        session.press(mode === 'boxing' ? 'jab' : 'lowKick');
        const step = (dt) => scene.update(0, dt);
        for (let i = 0; i < 40 && !session.playerStats.cleanHits; i++) step(16);
        const zoom = scene.cameras.main.zoom / scene.baseZoom;
        const remaining = session.rounds.remainingMs;
        step(30);
        const held = scene.impact.holdPose && session.rounds.remainingMs === remaining - 30;
        step(90);
        const restored = scene.cameras.main.zoom === scene.baseZoom && !scene.impact.active;
        // A valid buffered attack must still be processed while holding a visual pose.
        for (let i = 0; i < 6; i++) step(100);
        scene.impact.step(0, 'player', false);
        const queued = session.press('jab');
        step(16);
        if (!queued || session.player.move !== 'jab' || !scene.impact.holdPose)
          throw Error('Buffered attack was lost during the visual hold');
        scene.quitSession();
        if (scene.impact.active || scene.cameras.main.zoom !== scene.baseZoom)
          throw Error('Gym exit retained a camera effect');
        return { zoom, held, restored, hits: session.playerStats.cleanHits };
      }, mode);
      console.log(viewport.width, mode, ring);
      assert.equal(ring.hits, 1);
      assert.ok(Math.abs(ring.zoom - 1.035) < 1e-6 && ring.held && ring.restored);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
