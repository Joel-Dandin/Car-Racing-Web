'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'ai', 'race']) require('../js/' + name + '.js');
const A = globalThis.Apex, dt = 1 / 120;
for (const id of Object.keys(A.TRACKS)) for (const direction of ['forward', 'reverse']) test(id + ' / ' + direction + ' wet AI remains on the circuit', () => {
  const track = new A.Circuit(id, direction), settings = A.normalizeSettings({ track: id, direction, weather: 'wet', tire: 'wet' });
  const car = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings), ai = new A.DriverAI(track, 'pro');
  car.placeOnTrack(track, 0); let maxOffset = 0;
  for (let i = 0; i < 120 * 220 && car.totalDistance < track.length; i++) {
    car.step(dt, ai.controls(car, [car], dt, i * dt), track); maxOffset = Math.max(maxOffset, Math.abs(car.offset));
  }
  assert.ok(car.totalDistance >= track.length, 'wet AI completes the lap');
  assert.ok(maxOffset < track.halfWidth, 'wet AI remains inside track boundaries'); assert.equal(car.damage, 0);
});
for (const aero of ['speed', 'grip']) test(aero + ' aero and changed brake bias remain driveable', () => {
  const track = new A.Circuit('dunes'), settings = A.normalizeSettings({ track: 'dunes', aero, brakeBias: aero === 'speed' ? 54 : 65 });
  const car = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings), ai = new A.DriverAI(track, 'club');
  car.placeOnTrack(track, 0); let maxOffset = 0;
  for (let i = 0; i < 120 * 220 && car.totalDistance < track.length; i++) {
    car.step(dt, ai.controls(car, [car], dt, i * dt), track); maxOffset = Math.max(maxOffset, Math.abs(car.offset));
  }
  assert.ok(car.totalDistance >= track.length); assert.ok(maxOffset < track.halfWidth); assert.equal(car.damage, 0);
});
for (const id of ['dunes', 'alpine', 'metro']) test(id + ' full-grid race finishes with stable opponents', () => {
  const track = new A.Circuit(id), race = new A.Race(track, { best: () => null, saveBest: () => false });
  race.start({ track: id, laps: 1 }); race.state = 'running';
  const ai = new A.DriverAI(track, 'club');
  for (let i = 0; i < 120 * 180 && race.state === 'running'; i++) race.step(dt, ai.controls(race.player, race.cars, dt, race.elapsed));
  assert.equal(race.state, 'finished'); assert.ok(race.player.lastLap > 50);
  race.cars.forEach(car => { assert.ok(Number.isFinite(car.x + car.z + car.speed)); assert.ok(car.damage < 0.4); });
});
