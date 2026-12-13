import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  // Use the development server's real game modules in a small, manually stepped Arcade world.
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body></body>' }),
  );
  await page.goto(url);
  const results = await page.evaluate(async () => {
    const { VehiclePhysicsWorld } = await import('/src/client/systems/VehiclePhysicsWorld.ts');
    const { Phaser } = window;
    const scene = await new Promise((ready) => {
      new Phaser.Game({
        type: Phaser.HEADLESS,
        audio: { noAudio: true },
        physics: { default: 'arcade' },
        scene: {
          create() {
            ready(this);
          },
        },
      });
    });
    const world = scene.physics.world;
    world.setBounds(-5000, -5000, 10000, 10000);
    const walls = scene.physics.add.staticGroup();
    const fleet = new VehiclePhysicsWorld(scene, walls);
    const step = () => world.singleStep();
    const east = { x: 1, y: 0 };
    const add = (id, kind, x, y) => fleet.addAmbient(id, kind, { x, y }, east);
    const left = add('left', 'car', 0, 0);
    const right = add('right', 'taxi', 382, 0);
    left.setVelocity(180, 0);
    right.setVelocity(-180, 0);
    step();
    const headOn = [left.x, right.x, left.body.velocity.x, right.body.velocity.x];
    for (let i = 0; i < 30; i++) {
      left.drive({ throttle: 1, steer: 0 }, 1000 / 60);
      right.drive({ throttle: -1, steer: 0 }, 1000 / 60);
      step();
    }
    const held = [left.x, right.x];
    left.drive({ throttle: -1, steer: 0 }, 1000 / 60);
    step();
    const reversed = left.x;

    const van = add('side', 'van', 0, 500);
    const parked = add('parked', 'car', 381, 500);
    fleet.stop('parked');
    van.setVelocity(180, 120);
    step();
    const glancing = [van.x, van.y, van.body.velocity.x, van.body.velocity.y, parked.x];
    for (let i = 0; i < 9; i++) {
      van.drive({ throttle: 0, steer: 0 }, 1000 / 60);
      step();
    }
    const afterBrake = [van.y, van.body.velocity.y];

    const wall = scene.add.zone(201, 1000, 20, 600);
    scene.physics.add.existing(wall, true);
    walls.add(wall);
    const driver = add('driver', 'car', 0, 1000);
    driver.speed = 450;
    driver.setVelocity(450, 0);
    for (let i = 0; i < 90; i++) {
      step();
      driver.drive({ throttle: 1, steer: 0 }, 1000 / 60);
    }
    const againstWall = [driver.x, driver.speed, driver.body.velocity.x];

    const bus = add('bus', 'minibus', 0, 1600);
    const keke = fleet.addAmbient('keke', 'keke', { x: 252, y: 1600 }, { x: 0, y: 1 });
    bus.setVelocity(220, 0);
    keke.setVelocity(0, 90);
    step();
    const impact = {
      speeds: [bus.body.velocity.x, keke.body.velocity.x, keke.body.velocity.y],
      positions: [bus.x, keke.x],
      masses: [keke, left, right, van, bus].map((v) => v.body.mass),
      bounces: [keke, left, right, van, bus].map((v) => v.body.bounce.length()),
    };
    for (let i = 0; i < 6; i++) {
      fleet.moveToward('bus', { x: 0, y: 1600 }, { x: 2500, y: 1600 }, 220, 1000 / 60);
      step();
    }
    impact.busSpeedAfterBraking = bus.body.velocity.x;
    const beforeRecovery = keke.x;
    fleet.stop('bus');
    const laneStart = { x: 252, y: 1600 };
    const laneEnd = { x: 252, y: 3800 };
    const samples = [];
    for (let i = 0; i < 180; i++) {
      fleet.moveToward('keke', laneStart, laneEnd, 200, 1000 / 60);
      step();
      samples.push(keke.x);
    }
    fleet.moveToward('keke', laneStart, laneEnd, 0, 1000 / 60);
    const yielded = [keke.body.velocity.x, keke.body.velocity.y];

    const barrier = scene.add.zone(460, -800, 20, 500);
    scene.physics.add.existing(barrier, true);
    walls.add(barrier);
    const pinned = add('pinned', 'keke', 330, -800);
    const striker = add('striker', 'minibus', -2, -800);
    striker.setVelocity(300, 0);
    step();
    const pinnedState = [striker.x, pinned.x, striker.body.velocity.x, pinned.body.velocity.x];
    const turning = add('turning', 'car', 0, -1600);
    const neighbour = add('neighbour', 'taxi', 360, -1600);
    const separation = [];
    for (let i = 0; i < 12; i++) {
      step();
      separation.push(neighbour.x - turning.x);
    }
    return {
      headOn,
      held,
      reversed,
      glancing,
      afterBrake,
      againstWall,
      impact,
      beforeRecovery,
      samples,
      yielded,
      pinnedState,
      separation,
    };
  });
  assert.deepEqual(results.headOn, [1, 381, 0, 0]);
  assert.deepEqual(results.held, [1, 381]);
  assert.ok(results.reversed < 1, 'can reverse away immediately');
  assert.deepEqual(results.glancing, [1, 502, 0, 120, 381]);
  assert.ok(results.afterBrake[0] > 502 && results.afterBrake[1] === 0);
  assert.deepEqual(results.againstWall, [1, 0, 0]);
  assert.deepEqual(results.impact.masses, [1, 3, 3, 6, 10]);
  assert.deepEqual(results.impact.bounces, [0, 0, 0, 0, 0]);
  assert.deepEqual(results.impact.speeds, [200, 200, 90]);
  const [busX, kekeX] = results.impact.positions;
  assert.ok(busX > 3 && kekeX > 252 && kekeX - busX >= 250);
  assert.ok(results.impact.busSpeedAfterBraking >= 180, 'heavy bus retains momentum');
  assert.ok(Math.max(...results.samples) > 260, 'keke moves sideways under impact');
  assert.ok(Math.abs(results.samples.at(-1) - 252) < 1, 'keke returns to its lane');
  let previous = results.beforeRecovery;
  for (const sample of results.samples) {
    assert.ok(Math.abs(sample - previous) <= 3.4, 'bounded lateral movement at 60 Hz');
    previous = sample;
  }
  assert.deepEqual(results.yielded, [0, 0]);
  assert.deepEqual(results.pinnedState, [0, 330, 0, 0]);
  assert.equal(results.separation.at(-1), 380, 'pre-existing overlap resolves completely');
  assert.ok(results.separation.every((gap, i) => gap - (results.separation[i - 1] ?? 360) <= 2));
  console.log(
    'PASS Arcade head-on, held throttle, reverse, glancing, wall braking, heavy impact, pinning, overlap recovery, lane recovery and yield',
  );
} finally {
  await browser.close();
}
