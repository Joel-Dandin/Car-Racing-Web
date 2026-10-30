'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('three');

function eventTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    fire(type, event = {}) {
      for (const listener of listeners.get(type) || []) listener({ preventDefault() {}, ...event });
    }
  };
}
function harness() {
  let pads = [];
  const buttons = ['left', 'right'].map(drive => eventTarget({
    dataset: { drive }, classList: { add() {}, remove() {} }, setPointerCapture() {}
  }));
  const window = eventTarget();
  const document = eventTarget({
    activeElement: null,
    querySelectorAll: selector => selector === '[data-drive]' ? buttons : []
  });
  const context = vm.createContext({ window, document, navigator: { getGamepads: () => pads }, console });
  for (const file of ['config', 'math', 'tracks', 'cars', 'circuit', 'physics', 'input']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/', file + '.js'), 'utf8'), context, { filename: file + '.js' });
  }
  const A = context.Apex, input = new A.Input(() => {});
  input.enabled = true;
  return { A, input, window, buttons, setPad(axis) { pads = [{ id: 'Test gamepad', axes: [axis], buttons: [] }]; } };
}
const cases = [
  { name: 'A', source: 'keyboard', key: 'KeyA', direction: 'left' },
  { name: 'D', source: 'keyboard', key: 'KeyD', direction: 'right' },
  { name: 'Left arrow', source: 'keyboard', key: 'ArrowLeft', direction: 'left' },
  { name: 'Right arrow', source: 'keyboard', key: 'ArrowRight', direction: 'right' },
  { name: 'Left touch button', source: 'touch', direction: 'left' },
  { name: 'Right touch button', source: 'touch', direction: 'right' },
  { name: 'Gamepad stick left', source: 'gamepad', direction: 'left' },
  { name: 'Gamepad stick right', source: 'gamepad', direction: 'right' }
];
for (const carType of ['formula', 'gt', 'prototype', 'touring', 'classic']) for (const scenario of cases) test(carType + ' / ' + scenario.name + ' steers the car in the requested screen direction', () => {
  const h = harness(), { A, input } = h, track = new A.Circuit();
  const car = new A.Vehicle(A.CONFIG.teams[0], 0, track, { ...A.CONFIG.defaults, carType });
  car.placeOnTrack(track, 25, 0, 20);
  const start = { x: car.x, z: car.z, yaw: car.yaw }, side = scenario.direction === 'right' ? 1 : -1;
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.08, 1000);
  camera.position.set(start.x - Math.sin(start.yaw) * 10, 4, start.z - Math.cos(start.yaw) * 10);
  camera.lookAt(start.x + Math.sin(start.yaw) * 25, 0.7, start.z + Math.cos(start.yaw) * 25);
  camera.updateMatrixWorld(true);
  const before = new THREE.Vector3(start.x, 0.5, start.z).project(camera);
  if (scenario.source === 'keyboard') h.window.fire('keydown', { code: scenario.key, repeat: false });
  if (scenario.source === 'touch') h.buttons.find(b => b.dataset.drive === scenario.direction).fire('pointerdown', { pointerId: 1 });
  if (scenario.source === 'gamepad') h.setPad(side);
  for (let i = 0; i < 54; i++) car.step(1 / 120, { ...input.sample(1 / 120), throttle: 0.1 }, track);
  const after = new THREE.Vector3(car.x, 0.5, car.z).project(camera);
  assert.ok(input.steer * side < 0, 'input must match the +Z vehicle steering convention');
  assert.ok((after.x - before.x) * side > 0.005, 'car must move toward the requested side of a forward-facing camera');
  assert.ok(A.Math.angle(car.yaw - start.yaw) * side < -0.01, 'car heading must turn in the requested direction');
});
test('opposite buttons cancel and releasing touch steering returns to neutral', () => {
  const h = harness();
  h.window.fire('keydown', { code: 'KeyA' }); h.window.fire('keydown', { code: 'KeyD' });
  assert.equal(h.input.sample(1).steer, 0);
  h.input.clear();
  h.buttons[0].fire('pointerdown', { pointerId: 1 }); h.buttons[1].fire('pointerdown', { pointerId: 2 });
  assert.equal(h.input.sample(1).steer, 0);
  h.buttons[0].fire('pointerup', { pointerId: 1 });
  assert.ok(h.input.sample(1).steer < 0, 'remaining right touch button must steer right');
  h.buttons[1].fire('pointerup', { pointerId: 2 });
  assert.equal(h.input.touch.steer, 0);
  assert.ok(Math.abs(h.input.sample(2).steer) < 0.001);
});
test('gamepad dead zone remains neutral', () => {
  const h = harness(); h.setPad(0.05);
  assert.equal(h.input.sample(1).steer, 0);
});
