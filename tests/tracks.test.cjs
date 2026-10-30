'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'ai', 'storage', 'race']) require('../js/' + f + '.js');
const A = globalThis.Apex, dt = 1 / 120;
for (const id of Object.keys(A.TRACKS)) for (const direction of ['forward', 'reverse']) {
  test(id + ' / ' + direction + ' has continuous samples, valid DRS and projection', () => {
    const track = new A.Circuit(id, direction);
    assert.ok(track.length > 2000 && track.length < 6000);
    for (let s = -100; s < track.length; s += 37) {
      const p = track.sample(s, 2.5), q = track.project(p.x, p.z);
      assert.ok(Math.abs(track.delta(q.s, p.s)) < 0.2);
      assert.ok(Math.abs(q.offset - 2.5) < 0.06);
    }
    for (const [from, to] of track.drsZones) assert.ok(from >= 0 && to > from && to < track.length);
    assert.ok(track.pit.offset > track.halfWidth + 3);
    assert.equal(track.surface(track.pit.box, track.pit.offset), 'pit');
  });
  test(id + ' / ' + direction + ' AI completes a clean dry lap', () => {
    const track = new A.Circuit(id, direction), settings = A.normalizeSettings({ track: id, direction, mode: 'timeattack' });
    const car = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings), ai = new A.DriverAI(track, 'pro');
    car.placeOnTrack(track, 0); let max = 0, seconds = 0;
    for (let i = 0; i < 120 * 210 && car.totalDistance < track.length; i++) {
      car.step(dt, ai.controls(car, [car], dt, i * dt), track); max = Math.max(max, Math.abs(car.offset)); seconds = i * dt;
      assert.ok(Number.isFinite(car.x + car.z + car.speed));
    }
    console.log('Circuit AI:', id, direction, { km: +(track.length / 1000).toFixed(2), seconds: +seconds.toFixed(1), maxOffset: +max.toFixed(2), damage: +car.damage.toFixed(3) });
    assert.ok(car.totalDistance >= track.length, 'AI completes circuit'); assert.ok(max < track.halfWidth + 1); assert.ok(car.damage < 0.04);
  });
  test(id + ' / ' + direction + ' pit auto-drive services and exits', () => {
    const track = new A.Circuit(id, direction), race = new A.Race(track, { best: () => null, saveBest: () => false });
    race.start({ ...A.CONFIG.defaults, track: id, direction, mode: 'timeattack' }); race.state = 'running';
    const car = race.player; car.placeOnTrack(track, track.pit.entry - 5, 0, 35); car.startedLap = true; race.requestPit('hard');
    for (let i = 0; i < 120 * 100 && (!car.pitStops || car.pitActive); i++) race.step(dt, { throttle: car.pitStops ? 0 : 0.4 });
    assert.equal(car.pitStops, 1, 'service reached'); assert.equal(car.pitActive, false, 'pit exit completed'); assert.equal(car.tire, 'hard');
    assert.ok(Math.abs(car.offset) < 5);
  });
}
test('settings are bounded and invalid saved values fall back', () => {
  const s = A.normalizeSettings({ track: 'missing', opponents: 99, direction: 'sideways', brakeBias: 1000, volume: -1, cameraShake: 'no' });
  assert.equal(s.track, 'azure'); assert.equal(s.opponents, 7); assert.equal(s.direction, 'forward'); assert.equal(s.brakeBias, 65); assert.equal(s.volume, 0); assert.equal(s.cameraShake, true);
});
test('records separate tracks, direction and physics options; old Azure record key is preserved', () => {
  const store = new A.Storage(), base = A.normalizeSettings();
  assert.equal(store.recordKey(base), 'azure-dry-assisted');
  for (const changes of [{ track: 'dunes' }, { direction: 'reverse' }, { aero: 'speed' }, { fuelUse: false }, { wearRate: 'off' }, { brakeBias: 60 }]) assert.notEqual(store.recordKey({ ...base, ...changes }), store.recordKey(base));
});
test('grid size, start position, rolling velocity, practice and player paint options apply', () => {
  const race = new A.Race(new A.Circuit(), { best: () => null, saveBest: () => false });
  race.start({ track: 'dunes', opponents: 3, gridPosition: 'back', startType: 'rolling', livery: 'violet' });
  assert.equal(race.cars.length, 4); assert.equal(race.standings().indexOf(race.player), 3); assert.ok(race.player.speed > 16); assert.equal(race.player.team.color, A.CONFIG.liveries.violet.color);
  race.start({ mode: 'practice', opponents: 1, laps: 1 }); assert.equal(race.cars.length, 2);
  const p = race.player; p.startedLap = true; p.checkpoints = 7; p.totalDistance = race.track.length + 0.1; race.elapsed = 100;
  race.updateTiming(p, race.track.length - 0.1, dt); assert.equal(p.finished, false);
  race.start({ mode: 'timeattack', opponents: 7 }); assert.equal(race.cars.length, 1);
});
test('resource, damage and penalty switches affect gameplay rather than labels only', () => {
  const track = new A.Circuit(), s = A.normalizeSettings({ damage: 'off', wearRate: 'off', fuelUse: false, penalties: false });
  const car = new A.Vehicle(A.CONFIG.teams[0], 0, track, s); car.placeOnTrack(track, 25, 0, 15);
  const fuel = car.fuel; car.registerImpact(20); assert.equal(car.damage, 0);
  for (let i = 0; i < 120; i++) car.step(dt, { throttle: 0.5 }, track);
  assert.equal(car.fuel, fuel); assert.equal(car.wear, 0);
  const race = new A.Race(track, { best: () => null, saveBest: () => false }); race.start(s); race.state = 'running'; race.recover(); assert.equal(race.player.penalty, 0);
  assert.ok(A.CONFIG.aero.grip.downforce > A.CONFIG.aero.speed.downforce); assert.ok(A.CONFIG.aero.speed.drag < A.CONFIG.aero.grip.drag);
});
