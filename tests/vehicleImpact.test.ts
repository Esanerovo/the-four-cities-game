import assert from 'node:assert/strict';
import test from 'node:test';
import { recoveryVelocity, vehicleContact, VEHICLE_MASS } from '../src/shared/vehicleImpact.ts';

function vehicle(x: number, y: number, vx: number, vy: number, mass = VEHICLE_MASS.car) {
  return {
    x,
    y,
    prev: { x: x - vx / 60, y: y - vy / 60 },
    width: 100,
    height: 50,
    velocity: { x: vx, y: vy },
    mass,
    immovable: false,
  };
}

test('corner impact uses the last face crossed and leaves tangential velocity alone', () => {
  const car = vehicle(0, 0, 300, 60);
  const wall = { ...vehicle(98, 49, 0, 0), immovable: true };
  const hit = vehicleContact(car, wall);
  assert.ok(hit);
  assert.equal(hit.axis, 'x');
  assert.equal(hit.shiftA, -2);
  assert.equal(hit.shiftB, 0);
  assert.equal(hit.normalSpeed, 0);
  assert.equal(car.velocity.y, 60);
});

test('a heavy impact conserves normal momentum in either collider order', () => {
  const bus = vehicle(0, 0, 0, 220, VEHICLE_MASS.minibus);
  const keke = vehicle(0, 49, 90, 0, VEHICLE_MASS.keke);
  const forward = vehicleContact(bus, keke);
  const reverse = vehicleContact(keke, bus);
  assert.ok(forward && reverse);
  assert.equal(forward.axis, 'y');
  assert.equal(forward.normalSpeed, 200);
  assert.equal(reverse.normalSpeed, forward.normalSpeed);
  assert.ok(Math.abs(forward.shiftA - reverse.shiftB) < 1e-10);
  assert.ok(Math.abs(forward.shiftB - reverse.shiftA) < 1e-10);
  assert.ok(Math.abs(forward.shiftB + keke.y - (forward.shiftA + bus.y + bus.height)) < 1e-10);
});

test('old overlap releases gradually and does not brake a vehicle moving away', () => {
  const reversing = vehicle(0, 0, -60, 0);
  const parked = { ...vehicle(80, 0, 0, 0), immovable: true };
  const hit = vehicleContact(reversing, parked);
  assert.ok(hit);
  assert.equal(hit.normalSpeed, null);
  assert.equal(hit.shiftA, -1);
  assert.equal(vehicleContact(parked, { ...reversing, immovable: true }), null);
  assert.equal(vehicleContact(vehicle(-20, 0, 0, 0), parked), null);
});

test('displaced traffic converges to its lane at both 30 and 60 Hz', () => {
  for (const hz of [30, 60]) {
    const position = { x: 20, y: 60 };
    let velocity = { x: 0, y: 0 };
    for (let frame = 0; frame < hz * 3; frame++) {
      velocity = recoveryVelocity(
        position,
        velocity,
        { x: 0, y: 0 },
        { x: 1500, y: 0 },
        210,
        1000 / hz,
      );
      assert.ok(Math.hypot(velocity.x, velocity.y) <= 210.001);
      position.x += velocity.x / hz;
      position.y += velocity.y / hz;
    }
    assert.ok(Math.abs(position.y) < 1 && position.x > 550);
  }
});
