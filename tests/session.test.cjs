'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'ai', 'race']) require('../js/' + name + '.js');
const A = globalThis.Apex, dt = 1 / 120;
function make(settings = {}) {
  const track = new A.Circuit(), events = [];
  const race = new A.Race(track, { best: () => null, saveBest: () => false }, (type, data) => events.push({ type, data }));
  race.start({ ...A.CONFIG.defaults, ...settings }); race.state = 'running';
  return { track, race, events };
}
test('pit auto-drive enters, stops, services, and exits with no recovery teleport', () => {
  const { track, race, events } = make({ mode: 'timeattack' });
  const p = race.player;
  p.placeOnTrack(track, track.length - 240, 0, 38); p.startedLap = true; p.lapStart = 0; p.damage = 0.23; p.wear = 0.35;
  race.requestPit('hard');
  for (let i = 0; i < 120 * 80 && p.pitStops < 1; i++) race.step(dt, { throttle: 0.65 });
  console.log('Pit service telemetry:', { stops: p.pitStops, s: Math.round(p.s), offset: +p.offset.toFixed(2), speed: Math.round(p.speed * 3.6), active: p.pitActive, servicing: p.pitServicing, damage: p.damage });
  assert.equal(p.pitStops, 1, 'pit car should reach its box and receive service');
  assert.equal(p.tire, 'hard');
  for (let i = 0; i < 120 * 30 && p.pitActive; i++) race.step(dt, {});
  assert.equal(p.pitActive, false, 'control returns after exit');
  assert.ok(Math.abs(p.offset) < 5);
  assert.ok(events.some(event => event.type === 'pitService')); assert.ok(events.some(event => event.type === 'pitExit'));
});
test('eight-car AI race completes with lap times and stable car state', () => {
  const { track, race } = make({ laps: 1 });
  const playerAI = new A.DriverAI(track, 'club');
  for (let i = 0; i < 120 * 160 && race.state === 'running'; i++) race.step(dt, playerAI.controls(race.player, race.cars, dt, race.elapsed));
  console.log('Race telemetry:', race.cars.map(c => ({ driver: c.team.short, laps: c.completedLaps, offset: +c.offset.toFixed(2), damage: +c.damage.toFixed(2), distance: Math.round(c.totalDistance), lap: +c.lastLap.toFixed(2) })));
  assert.equal(race.state, 'finished'); assert.equal(race.player.completedLaps, 1); assert.ok(race.player.lastLap > 60 && race.player.lastLap < 150);
  assert.ok(race.cars.filter(c => c.completedLaps === 1).length >= 3);
  for (const c of race.cars) { assert.ok(Number.isFinite(c.x + c.z + c.vx + c.vz)); assert.ok(c.damage < 0.35); }
});
test('wet-compound AI completes the circuit on a wet track', () => {
  const { track, race } = make({ mode: 'timeattack', weather: 'wet', tire: 'wet' });
  const ai = new A.DriverAI(track, 'pro'), p = race.player; let max = 0;
  for (let i = 0; i < 120 * 160 && p.completedLaps < 1; i++) { race.step(dt, ai.controls(p, [p], dt, race.elapsed)); max = Math.max(max, Math.abs(p.offset)); }
  console.log('Wet lap telemetry:', { time: +p.lastLap.toFixed(2), maxOffset: +max.toFixed(2), damage: p.damage });
  assert.equal(p.completedLaps, 1); assert.ok(max < 9); assert.equal(p.damage, 0); assert.equal(p.drs, false);
});
