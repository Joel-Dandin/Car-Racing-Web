'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, edits) {
  const target = path.join(root, file); let text = fs.readFileSync(target, 'utf8');
  for (const [before, after] of edits) {
    if (!text.includes(before)) { if (text.includes(after)) continue; throw new Error('Expected text missing in ' + file + ': ' + before.slice(0, 90)); }
    text = text.replace(before, after);
  }
  fs.writeFileSync(target, text); console.log('Updated:', file);
}
patch('js/config.js', [
  ["A.VERSION = '1.1.0'", "A.VERSION = '1.2.0'"],
  ["track: 'azure', direction: 'forward', mode:", "carType: 'formula', track: 'azure', direction: 'forward', mode:"],
  ["const choices = {", "const choices = {\n      carType: Object.keys(A.CARS || { formula: true }),"]
]);
patch('js/physics.js', [
  ["const M = A.Math, C = A.CONFIG.car;", "const M = A.Math;"],
  ["this.team = team; this.id = index; this.isPlayer = index === 0;", "this.team = team; this.id = index; this.isPlayer = index === 0;\n      this.definition = A.getCar(settings.carType); this.carType = this.definition.id; this.spec = this.definition.spec;\n      const C = this.spec;"],
  ["this.fuelPerLap = 3.2 * track.length / 2691.1;", "this.fuelPerLap = 3.2 * C.fuelScale * track.length / 2691.1;"],
  ["this.rpm = 4500;", "this.rpm = C.idleRpm;"],
  ["maxSteer() { return 0.52 / (1 + Math.abs(this.forwardSpeed) / 27); }", "maxSteer() { return this.spec.steeringLock / (1 + Math.abs(this.forwardSpeed) / this.spec.steeringFalloff); }"],
  ["    shift(direction) {\n      if", "    shift(direction) {\n      const C = this.spec;\n      if"],
  ["M.clamp(this.gear + direction, 1, 8)", "M.clamp(this.gear + direction, 1, C.gears.length)"],
  ["this.shiftTimer = 0.11", "this.shiftTimer = C.shiftTime"],
  ["let mu = tire.grip * (1 - tempLoss)", "let mu = tire.grip * this.spec.tireGrip * (1 - tempLoss)"],
  ["const oldS = this.s;", "const C = this.spec, oldS = this.s;"],
  ["this.gear < 8", "this.gear < C.gears.length"],
  ["this.reversing ? 6000 : M.clamp(3900 + Math.abs(u) / C.gears[this.gear - 1] * 8800 + this.throttle * 450, 4300, 13100)", "this.reversing ? C.reverseRpm : M.clamp(C.baseRpm + Math.abs(u) / C.gears[this.gear - 1] * C.rpmRange + this.throttle * C.throttleRpm, C.idleRpm, C.redline)"],
  ["Boolean(input.boost &&", "Boolean(C.supportsBoost && input.boost &&"],
  ["Boolean(input.drs &&", "Boolean(C.supportsDrs && input.drs &&"],
  ["this.boost ? -0.038 : 0.005 + this.brake * Math.abs(u) * 0.00048", "this.boost ? -C.boostDrain : (0.005 + this.brake * Math.abs(u) * 0.00048) * C.energyRegen"],
  ["let longFront = -direction * Math.min(brakeForce * this.brakeBias, frontLimit * absReserve);", "let longFront = drive * C.frontDrive - direction * Math.min(brakeForce * this.brakeBias, frontLimit * absReserve);"],
  ["let longRear = drive - direction * Math.min", "let longRear = drive * (1 - C.frontDrive) - direction * Math.min"],
  ["const lateralUsage = Math.min(rearLimit * 0.85, Math.abs(desiredRear));\n        const driveLimit = Math.sqrt(Math.max(0, rearLimit * rearLimit - lateralUsage * lateralUsage));\n        longRear = Math.min(longRear, driveLimit);", "if (C.frontDrive > 0) {\n          const usage = Math.min(frontLimit * 0.85, Math.abs(desiredFront));\n          longFront = Math.min(longFront, Math.sqrt(Math.max(0, frontLimit * frontLimit - usage * usage)));\n        }\n        if (C.frontDrive < 1) {\n          const usage = Math.min(rearLimit * 0.85, Math.abs(desiredRear));\n          longRear = Math.min(longRear, Math.sqrt(Math.max(0, rearLimit * rearLimit - usage * usage)));\n        }"],
  ["const engineBrake = (1 - this.throttle) * 350", "const engineBrake = (1 - this.throttle) * C.engineBraking"],
  ["this.fuel - dt * (0.003 + this.throttle * 0.023)", "this.fuel - dt * (0.003 + this.throttle * 0.023) * C.fuelScale"]
]);
patch('js/ai.js', [
  ["const M = A.Math, C = A.CONFIG.car;", "const M = A.Math;"],
  ["const k = Math.abs(this.track.sample(s).curvature);", "const C = car.spec, k = Math.abs(this.track.sample(s).curvature);"],
  ["return Math.min(88,", "return Math.min(C.maxSpeed * 0.90,"],
  ["const track = this.track,", "const C = car.spec, track = this.track,"],
  ["let desired = 88;", "let desired = C.maxSpeed * 0.90;"],
  ["car.weather === 'wet' ? 7.5 : 12", "car.weather === 'wet' ? C.aiBrake * 0.625 : C.aiBrake"],
  ["const lookAhead = M.clamp(10 + speed * 0.42, 10, 46);", "const lookAhead = M.clamp(10 + speed * 0.42, 10, 46);"],
  ["boost: !pit &&", "boost: C.supportsBoost && !pit &&"],
  ["drs: car.drsAvailable", "drs: C.supportsDrs && car.drsAvailable"]
]);
patch('js/race.js', [
  ["car.drsAvailable = this.settings.weather === 'dry'", "car.drsAvailable = car.spec.supportsDrs && this.settings.weather === 'dry'"]
]);
patch('js/storage.js', [
  ["const base = s.track + '-' + s.weather + '-' + (s.assists ? 'assisted' : 'unassisted');", "const base = s.track + '-' + s.weather + '-' + (s.assists ? 'assisted' : 'unassisted') + (s.carType === 'formula' ? '' : '-car-' + s.carType);"],
  ["track: settings.track || 'azure', direction:", "carType: settings.carType || 'formula', track: settings.track || 'azure', direction:"]
]);
patch('js/audio.js', [
  ["const rpm = onGrid ? 5400 + throttle * 650 : car.rpm;", "const rpm = onGrid ? car.spec.idleRpm + car.spec.rpmRange * 0.16 : car.rpm;"],
  ["rpm / 60 * 3, 150, 720", "rpm / 60 * car.spec.audioPitch, 55, 720"],
  ["(0.13 + throttle * 0.16 + (car.boost ? 0.04 : 0)) * (car.shiftTimer", "(0.13 + throttle * 0.16 + (car.boost ? 0.04 : 0)) * car.spec.audioLevel * (car.shiftTimer"],
  ["1000 + throttle * 1800 + rpm * 0.085", "(1000 + throttle * 1800 + rpm * 0.085) * car.spec.audioFilter"],
  ["other.car.rpm / 60 * 3, 150, 720", "other.car.rpm / 60 * other.car.spec.audioPitch, 55, 720"]
]);
for (const file of fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.cjs'))) {
  const target = path.join(root, 'tests', file); let text = fs.readFileSync(target, 'utf8');
  if (!text.includes("'cars'")) { text = text.replace("'tracks',", "'tracks', 'cars',").replace("'tracks',", "'tracks',"); fs.writeFileSync(target, text); }
}
const pkgPath = path.join(root, 'package.json'), pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = '1.2.0'; pkg.scripts.test += ' tests/cars.test.cjs'; pkg.scripts['test:browser:cars'] = 'node tests/browser-cars.cjs';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
