'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, edits) {
  const target = path.join(root, file); let source = fs.readFileSync(target, 'utf8');
  for (const [before, after] of edits) {
    if (!source.includes(before)) { if (source.includes(after)) continue; throw new Error('Expected text not found in ' + file + ': ' + before.slice(0, 70)); }
    source = source.replace(before, after);
  }
  fs.writeFileSync(target, source); console.log('Updated:', file);
}
patch('js/physics.js', [
  ["this.transmission = this.isPlayer ? settings.transmission : 'auto';", "this.transmission = this.isPlayer ? settings.transmission : 'auto';\n      this.aero = A.CONFIG.aero[settings.aero] || A.CONFIG.aero.balanced;\n      this.brakeBias = (Number(settings.brakeBias) || 59) / 100;\n      this.damageScale = settings.damage === 'off' ? 0 : settings.damage === 'reduced' ? 0.35 : 1;\n      this.wearScale = settings.wearRate === 'off' ? 0 : settings.wearRate === 'fast' ? 3 : 1;\n      this.fuelEnabled = settings.fuelUse !== false;\n      this.fuelPerLap = 3.2 * track.length / 2691.1;"],
  ["this.fuel = settings.mode === 'race' ? 3.2 * settings.laps + 3 : 22;", "this.fuel = settings.mode === 'race' ? this.fuelPerLap * settings.laps + 3 : 22;"],
  ["const downforce = C.downforce * u * u", "const downforce = C.downforce * this.aero.downforce * u * u"],
  ["brakeForce * 0.59", "brakeForce * this.brakeBias"],
  ["brakeForce * 0.41", "brakeForce * (1 - this.brakeBias)"],
  ["const drag = C.drag * (this.drs ? 0.77 : 1)", "const drag = C.drag * this.aero.drag * (this.drs ? 0.77 : 1)"],
  ["* tire.wear * (this.tire === 'wet' && this.weather === 'dry' ? 2 : 1)", "* tire.wear * this.wearScale * (this.tire === 'wet' && this.weather === 'dry' ? 2 : 1)"],
  ["this.fuel = Math.max(0, this.fuel - dt * (0.003 + this.throttle * 0.023));", "if (this.fuelEnabled) this.fuel = Math.max(0, this.fuel - dt * (0.003 + this.throttle * 0.023));"],
  ["this.damage + Math.max(0, speed - 3) * 0.006", "this.damage + Math.max(0, speed - 3) * 0.006 * this.damageScale"]
]);
patch('js/ai.js', [
  ["mu * C.downforce / C.mass", "mu * C.downforce * car.aero.downforce / C.mass"],
  ["* (car.weather === 'wet' ? 0.86 : 1);", "* (car.weather === 'wet' ? 0.86 : 1) * track.pace;"],
  ["Math.sign(nearCurve) * Math.min(2, Math.abs(nearCurve) * 60)", "Math.sign(nearCurve) * Math.min(2, Math.abs(nearCurve) * 60)"],
  ["for (const other of cars)", "for (const other of (car.trafficEnabled === false ? [] : cars))"],
  ["const distance = M.mod(58 - car.s, track.length);", "const distance = M.mod(track.pit.box - car.s, track.length);"],
  ["if (blocking && !pit)", "if (blocking && !pit)"],
  ["state.lane = M.damp(state.lane, lane, pit ? 2.6 : 1.6, dt);", "lane = pit ? lane : M.clamp(lane, -Math.min(5.8, track.halfWidth - 2), Math.min(5.8, track.halfWidth - 2));\n      state.lane = M.damp(state.lane, lane, pit ? 2.6 : 1.6, dt);"]
]);
patch('js/input.js', [
  ["this.padButtons = []; this.pointerControls = new Map();", "this.padButtons = []; this.pointerControls = new Map();\n      this.steeringResponse = 1; this.gamepadDeadzone = 0.12;"],
  ["    clear() {", "    configure(settings) {\n      this.steeringResponse = M.clamp(Number(settings.steeringResponse) || 1, 0.6, 1.5);\n      this.gamepadDeadzone = M.clamp(Number(settings.gamepadDeadzone) || 0.12, 0.05, 0.25);\n    }\n    clear() {"],
  ["const deadZone = x => Math.abs(x) < 0.12 ? 0 : Math.sign(x) * (Math.abs(x) - 0.12) / 0.88;\n        if (Math.abs(pad.axes[0]) > 0.12) steer = deadZone(pad.axes[0]);", "const deadZone = x => Math.abs(x) < this.gamepadDeadzone ? 0 : Math.sign(x) * (Math.abs(x) - this.gamepadDeadzone) / (1 - this.gamepadDeadzone);\n        if (Math.abs(pad.axes[0]) > this.gamepadDeadzone) steer = deadZone(pad.axes[0]);"],
  ["Math.abs(steer) > 0 ? 7 : 10, dt)", "(Math.abs(steer) > 0 ? 7 : 10) * this.steeringResponse, dt)"]
]);
for (const file of ['tests/physics.test.cjs', 'tests/session.test.cjs', 'tests/input.test.cjs', 'tests/telemetry.cjs', 'tests/tune.cjs']) {
  const target = path.join(root, file); if (!fs.existsSync(target)) continue;
  let source = fs.readFileSync(target, 'utf8');
  if (!source.includes("'tracks'")) {
    source = source.replace("['config', 'math',", "['config', 'math', 'tracks',").replace("['config','math',", "['config','math','tracks',");
    fs.writeFileSync(target, source); console.log('Updated track imports:', file);
  }
}
const packageFile = path.join(root, 'package.json'), pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
pkg.version = '1.1.0'; pkg.scripts.test = 'node --test tests/physics.test.cjs tests/session.test.cjs tests/input.test.cjs tests/tracks.test.cjs';
fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n');
