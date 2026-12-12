import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION,
  facingDistance,
  newMotionState,
  recordGroundTravel,
  stepMotion,
} from '../src/shared/motionConfig.ts';
import {
  TRAFFIC,
  crossingWindow,
  freeRoamHint,
  junctionYields,
  vehicleApproaches,
} from '../src/shared/trafficConfig.ts';
import { TrafficRules } from '../src/client/systems/TrafficRules.ts';
import { NpcSteering } from '../src/client/systems/NpcSteering.ts';

test('player acceleration reaches walking and running targets without overshoot', () => {
  const state = newMotionState();
  stepMotion(state, MOTION.player.walkSpeed, 1, 100, MOTION.player);
  assert.equal(state.speed, MOTION.player.walkSpeed);
  assert.equal(state.phase, 'walk');
  for (let i = 0; i < 5; i++) stepMotion(state, MOTION.player.runSpeed, 1, 100, MOTION.player);
  assert.equal(state.speed, MOTION.player.runSpeed);
  assert.equal(state.phase, 'run');
});

test('run release decelerates through recovery to idle', () => {
  const state = newMotionState();
  stepMotion(state, 100, 1, 100, MOTION.player);
  stepMotion(state, 0, 1, 100, MOTION.player);
  assert.equal(state.phase, 'idle');
  for (let i = 0; i < 6; i++) stepMotion(state, 0, 1, 100, MOTION.player);
  assert.equal(state.speed, 0);
  assert.equal(state.phase, 'idle');
});

test('turns above 45 degrees blend over frames; wraparound uses shortest path', () => {
  const state = newMotionState(7);
  assert.equal(facingDistance(7, 1), 2);
  stepMotion(state, 0, 1, 16, MOTION.player);
  assert.equal(state.facing, 7);
  assert.equal(state.phase, 'turn-in-place');
  stepMotion(state, 0, 1, 42, MOTION.player);
  assert.equal(state.facing, 0);
  stepMotion(state, 0, 1, 42, MOTION.player);
  assert.equal(state.facing, 1);
});

test('idle variation and footstep hooks advance deterministically', () => {
  const state = newMotionState();
  for (let i = 0; i < 269; i++) stepMotion(state, 0, 1, 16, MOTION.player);
  assert.equal(state.idleVariation, 1);
  for (let i = 0; i < 5; i++) stepMotion(state, 120, 1, 100, MOTION.player);
  assert.equal(state.steps, 0, 'requested movement against a wall has no footstep');
  recordGroundTravel(state, 88, MOTION.player);
  assert.equal(state.steps, 2);
  recordGroundTravel(state, 0, MOTION.player);
  assert.equal(state.steps, 2);
});

test('junction priority is one sided and inside vehicle can clear', () => {
  const junction = TRAFFIC.junctions[0];
  const main = { id: 'main', x: junction.x - 130, y: junction.y, heading: { x: 1, y: 0 } };
  const side = { id: 'side', x: junction.x, y: junction.y - 88, heading: { x: 0, y: 1 } };
  assert.equal(junctionYields(side, main, junction), true);
  assert.equal(junctionYields(main, side, junction), false);
  side.y = junction.y - 20;
  assert.equal(junctionYields(side, main, junction), false);
});

test('crossing windows distinguish inside, waiting and clear', () => {
  const crossing = TRAFFIC.crossings[0];
  assert.equal(crossingWindow(crossing, crossing), 'inside');
  assert.equal(crossingWindow({ x: crossing.x + 80, y: crossing.y }, crossing), 'waiting');
  assert.equal(crossingWindow({ x: crossing.x + 180, y: crossing.y }, crossing), 'clear');
});

test('vehicle approach tests forward direction and lateral lane distance', () => {
  const vehicle = { id: 'car', x: 0, y: 0, heading: { x: 1, y: 0 } };
  assert.equal(vehicleApproaches(vehicle, { x: 60, y: 10 }, 100, 20), true);
  assert.equal(vehicleApproaches(vehicle, { x: -10, y: 0 }, 100, 20), false);
  assert.equal(vehicleApproaches(vehicle, { x: 60, y: 30 }, 100, 20), false);
});

test('Free Roam gives a soft warning only at speed near a pedestrian', () => {
  const vehicle = { id: 'player', x: 0, y: 0, heading: { x: 1, y: 0 } };
  assert.match(freeRoamHint(vehicle, { x: 110, y: 2 }, 200) ?? '', /Slow/);
  assert.equal(freeRoamHint(vehicle, { x: 110, y: 2 }, 20), null);
  assert.equal(freeRoamHint(vehicle, { x: -110, y: 2 }, 200), null);
});

test('ambient traffic slows for a crossing pedestrian and stops only at close range', () => {
  const rules = new TrafficRules();
  const vehicle = { id: 'car', x: 1360, y: 1970, heading: { x: 1, y: 0 } };
  assert.equal(rules.speedFactor(vehicle, [vehicle], [], null), 1);
  assert.equal(rules.speedFactor(vehicle, [vehicle], [{ x: 1470, y: 1970 }], null), 0.25);
  assert.equal(rules.speedFactor(vehicle, [vehicle], [{ x: 1400, y: 1970 }], null), 0);
  assert.equal(rules.speedFactor(vehicle, [vehicle], [{ x: 1400, y: 2050 }], null), 1);
});

test('secondary road vehicle stops completely until priority vehicle clears junction', () => {
  const junction = TRAFFIC.junctions[0];
  const main = {
    id: 'main',
    kind: 'car' as const,
    x: junction.x - 180,
    y: junction.y,
    heading: { x: 1, y: 0 },
  };
  const side = {
    id: 'side',
    kind: 'taxi' as const,
    x: junction.x,
    y: junction.y - 270,
    heading: { x: 0, y: 1 },
  };
  const rules = new TrafficRules();
  assert.equal(rules.speedFactor(side, [side, main], [], null), 0);
  assert.equal(rules.speedFactor(main, [side, main], [], null), 1);
  main.x = junction.x - 800;
  assert.equal(rules.speedFactor(side, [side, main], [], null), 1);
});

test('pedestrian yield uses road edge even with no nearby building solid', () => {
  const steering = new NpcSteering();
  const at = { x: 0, y: 0 };
  const vehicle = { x: 25, y: 0, kind: 'car' as const, heading: { x: 1, y: 0 } };
  const road = { x: -50, y: -20, width: 100, height: 40 };
  assert.equal(steering.step(at, 48, 0, 100, [vehicle], [at], null, [], 'wide', [road]).x, 0);
});

test('NPC checks traffic, waits briefly after it clears, then resumes', () => {
  const steering = new NpcSteering();
  const at = { x: 0, y: 0 };
  const vehicle = { x: 25, y: 0, kind: 'car' as const, heading: { x: 1, y: 0 } };
  // The NPC must be near a road rect for the curbYieldDistance guard to activate.
  const road = { x: -50, y: -20, width: 100, height: 40 };
  assert.equal(steering.step(at, 48, 0, 100, [vehicle], [at], null, [], 'wide', [road]).x, 0);
  assert.equal(steering.step(at, 48, 0, 100, [], [at], null, [], 'wide', [road]).x, 0);
  const resumed = steering.step(at, 48, 0, 400, [], [at], null, [], 'wide', [road]);
  assert.ok(resumed.x > 0);
});

test('a pedestrian waits for an approaching vehicle but clears the lane once it stops short', () => {
  const steering = new NpcSteering();
  const pedestrian = { x: 0, y: -48 };
  const vehicle = {
    x: -235,
    y: 0,
    kind: 'car' as const,
    heading: { x: 1, y: 0 },
    velocity: { x: 200, y: 0 },
  };
  const road = { x: -500, y: -60, width: 1000, height: 120 };
  const step = () => steering.step(pedestrian, 0, 48, 100, [vehicle], [], null, [], 'wide', [road]);
  assert.equal(step().y, 0);
  vehicle.velocity.x = 0;
  for (let frame = 0; frame < 4; frame++) assert.equal(step().y, 0);
  assert.ok(step().y > 0);
});
