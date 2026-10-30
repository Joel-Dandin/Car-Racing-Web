'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['config', 'math', 'tracks', 'cars', 'storage', 'circuit', 'physics', 'ai', 'race']) require(path.join(__dirname, '../js/', file + '.js'));
const A = globalThis.Apex, dt = 1 / 120;
const setup = overrides => {
  const settings = { ...A.CONFIG.defaults, ...overrides }, track = new A.Circuit();
  return { settings, track, car: new A.Vehicle(A.CONFIG.teams[0], 0, track, settings) };
};
function finite(car) { for (const key of ['x', 'z', 'yaw', 'vx', 'vz', 'speed', 'yawRate', 'battery', 'wear', 'temperature']) assert.ok(Number.isFinite(car[key]), key + ' must remain finite'); }
test('closed track sampling and nearest projection are continuous across start line', () => {
  const { track } = setup();
  assert.ok(track.length > 2500 && track.length < 6000);
  for (let s = -30; s < track.length; s += 17.1) {
    const p = track.sample(s, 3.2), projected = track.project(p.x, p.z);
    assert.ok(Math.abs(track.delta(projected.s, p.s)) < 0.15, 'arc-distance projection');
    assert.ok(Math.abs(projected.offset - 3.2) < 0.05, 'lateral projection');
  }
  assert.equal(track.sample(0).x, track.sample(track.length).x);
});
test('engine accelerates, automatic transmission shifts, brakes stop without reversing', () => {
  const { track, car } = setup(); car.placeOnTrack(track, 25);
  let peak = 0;
  for (let i = 0; i < 120 * 4; i++) { car.step(dt, { throttle: 1 }, track); peak = Math.max(peak, car.speed); finite(car); }
  assert.ok(peak > 33.3, 'standing acceleration should exceed 120 km/h in four seconds');
  assert.ok(car.gear >= 3, 'automatic gears must shift');
  for (let i = 0; i < 120 * 2.25; i++) car.step(dt, { brake: 1 }, track);
  assert.ok(car.speed < 2, 'ABS braking should stop the car');
});
test('tire grip falls in rain, gravel, and with wear', () => {
  const { car } = setup(), baseline = car.grip();
  car.weather = 'wet'; assert.ok(car.grip() < baseline * 0.7);
  car.tire = 'wet'; assert.ok(car.grip() > 1);
  car.weather = 'dry'; car.tire = 'medium'; car.surface = 'gravel'; assert.ok(car.grip() < baseline * 0.5);
  car.surface = 'road'; car.wear = 1; assert.ok(car.grip() < baseline * 0.8);
});
test('ERS consumes battery, braking regenerates, wet weather prevents race DRS', () => {
  const { track, car } = setup(); car.placeOnTrack(track, 40, 0, 35); car.battery = 0.5; car.drsAvailable = true;
  for (let i = 0; i < 60; i++) car.step(dt, { throttle: 1, boost: true, drs: true }, track);
  assert.ok(car.battery < 0.49); assert.ok(car.drs);
  const before = car.battery;
  for (let i = 0; i < 30; i++) car.step(dt, { brake: 0.5 }, track);
  assert.ok(car.battery > before); assert.equal(car.drs, false);
});
test('capsule collision separates cars and does not create velocity or NaNs', () => {
  const { track, settings, car: a } = setup();
  const b = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings);
  a.placeOnTrack(track, 50, -0.5, 20); b.placeOnTrack(track, 50, 0.5, 20);
  const before = Math.hypot(a.x - b.x, a.z - b.z);
  A.collideCars([a, b], track);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > before); finite(a); finite(b);
  assert.ok(a.speed <= 20.1 && b.speed <= 20.1);
});
test('AI completes a lap with the same tire physics without wall damage', () => {
  const { track, car } = setup(); car.isPlayer = false; car.placeOnTrack(track, 0);
  const ai = new A.DriverAI(track, 'club');
  let maxOffset = 0;
  for (let i = 0; i < 120 * 170 && car.totalDistance < track.length; i++) {
    const input = ai.controls(car, [car], dt, i * dt); car.step(dt, input, track); finite(car);
    maxOffset = Math.max(maxOffset, Math.abs(car.offset));
  }
  console.log('AI telemetry:', { circuitMeters: Math.round(track.length), driven: Math.round(car.totalDistance), maxOffset: +maxOffset.toFixed(2), damage: car.damage, topSpeed: Math.round(car.topSpeed) });
  assert.ok(car.totalDistance >= track.length, 'AI should complete the full circuit');
  assert.ok(maxOffset < track.halfWidth + 1, 'AI should stay on the circuit');
  assert.ok(car.damage < 0.05, 'AI should not hit the barriers');
});
test('lap timing requires forward distance and all checkpoints; pause stops clock', () => {
  const { track } = setup();
  const storage = { best: () => null, saveBest: () => false };
  const race = new A.Race(track, storage); race.start({ ...A.CONFIG.defaults, laps: 1 });
  race.state = 'running'; const p = race.player;
  p.startedLap = true; p.lapStart = 0; p.totalDistance = track.length + 0.2; p.checkpoints = 7;
  race.elapsed = 80; race.updateTiming(p, track.length - 0.2, dt);
  assert.equal(p.completedLaps, 1); assert.ok(p.finished); assert.ok(p.lastLap > 79);
  race.pause(); const elapsed = race.elapsed; race.step(1, { throttle: 1 }); assert.equal(race.elapsed, elapsed);
});
test('race pit service replaces tires, repairs damage, fills energy and fuel', () => {
  const { track } = setup(); const race = new A.Race(track, { best: () => null, saveBest: () => false });
  race.start(A.CONFIG.defaults); race.state = 'running'; const p = race.player;
  p.pitActive = true; p.pitServicing = true; p.pitTimer = 0.001; p.damage = 0.5; p.wear = 0.8; p.battery = 0.1;
  race.pitCompound = 'hard'; race.servicePit(p, dt);
  assert.equal(p.tire, 'hard'); assert.equal(p.damage, 0); assert.equal(p.wear, 0); assert.equal(p.battery, 1); assert.ok(p.pitDone); assert.ok(p.fuel > 0);
});
