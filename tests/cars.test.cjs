'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'ai', 'storage', 'race']) require('../js/' + f + '.js');
const A = globalThis.Apex, dt = 1 / 120;
for (const id of Object.keys(A.CARS)) {
  test(id + ' physics uses its own mass, grip, power, gears and assist capabilities', () => {
    const track = new A.Circuit(), settings = A.normalizeSettings({ carType: id, mode: 'timeattack' });
    const car = new A.Vehicle(A.CONFIG.teams[0], 0, track, settings), spec = A.CARS[id].spec;
    assert.equal(car.carType, id); assert.equal(car.spec.mass, spec.mass);
    assert.equal(car.spec.gears.length, spec.gears.length);
    car.placeOnTrack(track, 25, 0, 30); car.drsAvailable = true;
    car.step(dt, { throttle: 1, boost: true, drs: true }, track);
    assert.equal(car.boost, spec.supportsBoost); assert.equal(car.drs, spec.supportsDrs);
    car.transmission = 'manual'; car.shiftTimer = 0; car.gear = spec.gears.length; car.shift(1); assert.equal(car.gear, spec.gears.length);
    car.shiftTimer = 0; car.gear = 1; car.shift(-1); assert.equal(car.gear, 1);
  });
  for (const trackId of Object.keys(A.TRACKS)) for (const weather of ['dry', 'wet']) {
    test(id + ' / ' + trackId + ' / ' + weather + ' AI completes the circuit', () => {
      const track = new A.Circuit(trackId), settings = A.normalizeSettings({ carType: id, track: trackId, weather, tire: weather === 'wet' ? 'wet' : 'medium', mode: 'timeattack' });
      const car = new A.Vehicle(A.CONFIG.teams[1], 1, track, settings), ai = new A.DriverAI(track, 'pro');
      car.placeOnTrack(track, 0); let max = 0, time = 0;
      for (let i = 0; i < 120 * 280 && car.totalDistance < track.length; i++) {
        car.step(dt, ai.controls(car, [car], dt, i * dt), track); max = Math.max(max, Math.abs(car.offset)); time = i * dt;
        assert.ok(Number.isFinite(car.x + car.z + car.speed + car.yawRate), 'finite physics state');
      }
      if (max >= track.halfWidth || car.totalDistance < track.length) console.log('Class telemetry:', { id, trackId, weather, time, max, damage: car.damage, distance: car.totalDistance });
      assert.ok(car.totalDistance >= track.length, 'AI completes lap'); assert.ok(max < track.halfWidth + 1); assert.ok(car.damage < 0.04);
    });
  }
  test(id + ' pit stop changes tires and returns driving control', () => {
    const track = new A.Circuit('metro', 'reverse'), race = new A.Race(track, { best: () => null, saveBest: () => false });
    race.start({ carType: id, track: 'metro', direction: 'reverse', mode: 'timeattack' }); race.state = 'running';
    race.player.placeOnTrack(track, track.pit.entry - 5, 0, 32); race.player.startedLap = true; race.requestPit('hard');
    for (let i = 0; i < 120 * 110 && (!race.player.pitStops || race.player.pitActive); i++) race.step(dt, { throttle: 0.4 });
    assert.equal(race.player.pitStops, 1); assert.equal(race.player.pitActive, false); assert.equal(race.player.tire, 'hard');
  });
}
test('lap record keys separate car classes while retaining old Formula keys', () => {
  const store = new A.Storage(); assert.equal(store.recordKey(A.normalizeSettings()), 'azure-dry-assisted');
  const keys = Object.keys(A.CARS).map(carType => store.recordKey(A.normalizeSettings({ carType })));
  assert.equal(new Set(keys).size, keys.length); assert.equal(A.normalizeSettings({ carType: 'invalid' }).carType, 'formula');
});
test('race opponents use the selected class and per-class gearbox', () => {
  const race = new A.Race(new A.Circuit(), { best: () => null, saveBest: () => false });
  race.start({ carType: 'touring' }); race.cars.forEach(car => { assert.equal(car.carType, 'touring'); assert.equal(car.spec.gears.length, 6); assert.equal(car.spec.frontDrive, 1); });
});
