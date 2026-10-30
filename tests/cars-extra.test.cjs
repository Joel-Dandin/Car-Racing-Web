'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'ai', 'race']) require('../js/' + f + '.js');
const A = globalThis.Apex, dt = 1 / 120;
for (const id of Object.keys(A.CARS)) {
  for (const trackId of Object.keys(A.TRACKS)) test(id + ' / ' + trackId + ' reverse layout remains driveable', () => {
    const track = new A.Circuit(trackId, 'reverse'), settings = A.normalizeSettings({ carType: id, track: trackId, direction: 'reverse' });
    const car = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings), ai = new A.DriverAI(track, 'pro');
    car.placeOnTrack(track, 0); let max = 0;
    for (let i = 0; i < 120 * 220 && car.totalDistance < track.length; i++) {
      car.step(dt, ai.controls(car, [car], dt, i * dt), track); max = Math.max(max, Math.abs(car.offset));
    }
    assert.ok(car.totalDistance >= track.length); assert.ok(max < track.halfWidth + 1); assert.ok(car.damage < 0.04);
  });
  test(id + ' brakes to rest and shifts its automatic gearbox', () => {
    const track = new A.Circuit(), settings = A.normalizeSettings({ carType: id });
    const car = new A.Vehicle(A.CONFIG.teams[0], 0, track, settings);
    car.placeOnTrack(track, 25, 0, 30);
    for (let i = 0; i < 120 * 3.5 && car.speed > 0.15; i++) car.step(dt, { brake: 1 }, track);
    assert.ok(car.speed < 0.5, 'braking stops the car'); assert.equal(car.reversing, false);
    car.placeOnTrack(track, 25, 0, 36); car.gear = 1; car.shiftTimer = 0;
    for (let i = 0; i < 100; i++) car.step(dt, { throttle: 0.2 }, track);
    assert.ok(car.gear > 1 && car.gear <= car.spec.gears.length); assert.ok(car.rpm <= car.spec.redline);
  });
}
test('different classes have measurably different acceleration', () => {
  const track = new A.Circuit(), speeds = {};
  for (const id of Object.keys(A.CARS)) {
    const car = new A.Vehicle(A.CONFIG.teams[0], 0, track, A.normalizeSettings({ carType: id })); car.placeOnTrack(track, 25);
    for (let i = 0; i < 120 * 4; i++) car.step(dt, { throttle: 1 }, track);
    speeds[id] = car.speed;
  }
  assert.ok(speeds.formula > speeds.touring * 1.25);
  assert.ok(speeds.prototype > speeds.gt); assert.ok(speeds.classic > speeds.touring);
});
test('mixed-mass collisions conserve linear momentum and separate overlapping capsules', () => {
  const track = new A.Circuit();
  const a = new A.Vehicle(A.CONFIG.teams[0], 0, track, A.normalizeSettings({ carType: 'classic' }));
  const b = new A.Vehicle(A.CONFIG.teams[1], 1, track, A.normalizeSettings({ carType: 'gt' }));
  a.placeOnTrack(track, 50, -0.5, 20); b.placeOnTrack(track, 50, 0.5, 20);
  const n = track.sample(50), ma = a.spec.mass + a.fuel, mb = b.spec.mass + b.fuel;
  a.vx += n.nx * 5; a.vz += n.nz * 5; b.vx -= n.nx * 2; b.vz -= n.nz * 2;
  const momentum = { x: a.vx * ma + b.vx * mb, z: a.vz * ma + b.vz * mb };
  const velocityA = { x: a.vx, z: a.vz }, velocityB = { x: b.vx, z: b.vz };
  A.collideCars([a, b], track);
  assert.ok(Math.abs(a.vx * ma + b.vx * mb - momentum.x) < 0.0001);
  assert.ok(Math.abs(a.vz * ma + b.vz * mb - momentum.z) < 0.0001);
  assert.ok(Math.hypot(a.vx - velocityA.x, a.vz - velocityA.z) > Math.hypot(b.vx - velocityB.x, b.vz - velocityB.z));
  assert.ok(Math.abs(a.offset - b.offset) >= a.spec.collisionRadius + b.spec.collisionRadius - 0.05);
});
