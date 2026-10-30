'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, edits) {
  const target = path.join(root, file); let source = fs.readFileSync(target, 'utf8');
  for (const [before, after] of edits) {
    if (!source.includes(before)) { if (source.includes(after)) continue; throw new Error('Expected text missing in ' + file + ': ' + before.slice(0, 85)); }
    source = source.replace(before, after);
  }
  fs.writeFileSync(target, source); console.log('Updated:', file);
}
patch('js/car-models.js', [
  ['    this.taperedBody(body, bodySections, paint);', `    // A narrow central shell and notched side panels leave visible wheel arches.
    this.taperedBody(body, bodySections.map(([z, w, bottom, top]) => [z, w * 0.68, bottom, top]), paint);
    const axles = [spec.frontLength - 0.18, -spec.rearLength - 0.04].sort((a, b) => a - b);
    const radius = spec.wheelRadius + 0.065, centerY = spec.wheelRadius + 0.07, shape = new T.Shape();
    shape.moveTo(-length, 0.25);
    for (const axle of axles) {
      shape.lineTo(axle - radius, 0.25); shape.lineTo(axle - radius, centerY);
      for (let j = 0; j <= 22; j++) { const angle = Math.PI - j / 22 * Math.PI; shape.lineTo(axle + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius); }
      shape.lineTo(axle + radius, 0.25);
    }
    shape.lineTo(length, 0.27); shape.lineTo(length, touring ? 0.68 : 0.52);
    shape.lineTo(axles[1] + 0.52, 0.81); shape.lineTo(axles[1], touring ? 0.91 : 0.90); shape.lineTo(axles[1] - 0.50, 0.82);
    shape.lineTo(axles[0] + 0.54, 0.82); shape.lineTo(axles[0], touring ? 0.92 : 0.91); shape.lineTo(axles[0] - 0.52, 0.80);
    shape.lineTo(-length, touring ? 0.79 : 0.66); shape.closePath();
    const sideMaterial = paint.clone(); sideMaterial.side = T.DoubleSide;
    for (const side of [-1, 1]) {
      const panel = new T.Mesh(new T.ShapeGeometry(shape), sideMaterial); panel.rotation.y = -Math.PI / 2;
      panel.position.x = side * (width / 2 - 0.005); panel.castShadow = true; body.add(panel);
      for (const axle of axles) {
        const arch = new T.Mesh(new T.TorusGeometry(radius + 0.012, 0.04, 7, 24, Math.PI), paint);
        arch.rotation.y = Math.PI / 2; arch.position.set(side * (width / 2 - 0.018), centerY, axle); arch.castShadow = true; body.add(arch);
      }
    }`],
  ["[-1.40, 0.66, 0.27, 0.94], [-0.74, 0.61, 0.27, 0.88], [0.69, 0.56, 0.27, 0.55], [1.47, 0.68, 0.27, 0.91]", "[-1.96, 0.62, 0.44, 0.74], [-1.40, 0.66, 0.85, 0.94], [-0.87, 0.61, 0.46, 0.88], [0.69, 0.56, 0.27, 0.55], [1.06, 0.65, 0.63, 0.83], [1.47, 0.68, 0.84, 0.91], [1.91, 0.58, 0.58, 0.73]"]
]);
patch('js/ui.js', [
  ["this.closeDialogs(); document.body.classList.remove('racing');", "this.closeDialogs(); document.body.classList.remove('racing');\n      document.querySelectorAll('[data-session-option]').forEach(element => element.disabled = false);"],
  ["this.el('energy-row').classList.toggle('unavailable', !car.spec.supportsBoost);", "this.el('energy-row').classList.toggle('unavailable', !car.spec.supportsBoost);\n      this.el('energy-label').firstChild.nodeValue = car.spec.supportsBoost ? (car.carType === 'formula' ? 'ERS ' : 'BOOST ') : 'NO BOOST ';\n      document.querySelector('[data-drive=boost]').disabled = !car.spec.supportsBoost;\n      document.querySelector('[data-drive=drs]').disabled = !car.spec.supportsDrs;"],
  ["drs.classList.toggle('unsupported', !car.spec.supportsDrs);", "drs.classList.toggle('unsupported', !car.spec.supportsDrs);\n      drs.firstChild.nodeValue = car.spec.supportsDrs ? 'DRS ' : 'NO DRS ';"]
]);
// Per-car capsule dimensions and mass-weighted impulses replace the single Formula collision shape.
const file = path.join(root, 'js/physics.js'); let physics = fs.readFileSync(file, 'utf8');
const begin = physics.indexOf('  function collideCars(cars, track) {'), end = physics.indexOf('  A.Vehicle = Vehicle;');
if (begin < 0 || end < begin) throw new Error('Collision function not found.');
physics = physics.slice(0, begin) + `  function collideCars(cars, track) {
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j], ac = a.spec, bc = b.spec;
      if (a.pitServicing || b.pitServicing || Math.hypot(a.x - b.x, a.z - b.z) > ac.collisionSegment + bc.collisionSegment + ac.collisionRadius + bc.collisionRadius + 0.05) continue;
      const ax = Math.sin(a.yaw), az = Math.cos(a.yaw), bx = Math.sin(b.yaw), bz = Math.cos(b.yaw);
      const a0x = a.x - ax * ac.collisionSegment, a0z = a.z - az * ac.collisionSegment;
      const b0x = b.x - bx * bc.collisionSegment, b0z = b.z - bz * bc.collisionSegment;
      const d1x = ax * ac.collisionSegment * 2, d1z = az * ac.collisionSegment * 2;
      const d2x = bx * bc.collisionSegment * 2, d2z = bz * bc.collisionSegment * 2;
      const rx = a0x - b0x, rz = a0z - b0z;
      const aa = d1x * d1x + d1z * d1z, ee = d2x * d2x + d2z * d2z;
      const bb = d1x * d2x + d1z * d2z, cc = d1x * rx + d1z * rz, ff = d2x * rx + d2z * rz;
      const denominator = aa * ee - bb * bb;
      let s = denominator > 0.0001 ? M.clamp((bb * ff - cc * ee) / denominator, 0, 1) : 0;
      let t = (bb * s + ff) / ee;
      if (t < 0) { t = 0; s = M.clamp(-cc / aa, 0, 1); }
      else if (t > 1) { t = 1; s = M.clamp((bb - cc) / aa, 0, 1); }
      const dx = b0x + d2x * t - a0x - d1x * s, dz = b0z + d2z * t - a0z - d1z * s;
      const distance = Math.hypot(dx, dz), overlap = ac.collisionRadius + bc.collisionRadius - distance;
      if (overlap <= 0) continue;
      const fallbackX = b.x - a.x, fallbackZ = b.z - a.z, fallback = Math.hypot(fallbackX, fallbackZ);
      const nx = distance > 0.001 ? dx / distance : fallback > 0.001 ? fallbackX / fallback : az;
      const nz = distance > 0.001 ? dz / distance : fallback > 0.001 ? fallbackZ / fallback : -ax;
      const invA = 1 / (ac.mass + a.fuel), invB = 1 / (bc.mass + b.fuel), invSum = invA + invB;
      const correction = overlap + 0.005;
      a.x -= nx * correction * invA / invSum; a.z -= nz * correction * invA / invSum;
      b.x += nx * correction * invB / invSum; b.z += nz * correction * invB / invSum;
      const relative = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (relative < 0) {
        const impulse = -relative * 1.1 / invSum;
        a.vx -= nx * impulse * invA; a.vz -= nz * impulse * invA;
        b.vx += nx * impulse * invB; b.vz += nz * impulse * invB;
        a.registerImpact(-relative * 0.62); b.registerImpact(-relative * 0.62);
        a.yawRate += (nx * az - nz * ax) * relative * 0.007 * 1550 / ac.inertia;
        b.yawRate -= (nx * bz - nz * bx) * relative * 0.007 * 1550 / bc.inertia;
      }
      for (const car of [a, b]) {
        const p = track.project(car.x, car.z, car.trackIndex); car.s = p.s; car.offset = p.offset; car.trackIndex = p.index;
      }
    }
  }
` + physics.slice(end);
fs.writeFileSync(file, physics); console.log('Updated: per-class capsule collision geometry and mass weighting.');
const pkgPath = path.join(root, 'package.json'), pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.scripts.assets = 'node tools/vendor.cjs && node tools/generate-assets.cjs && node tools/generate-car-assets.cjs';
pkg.scripts['test:browser'] = 'node tests/browser.cjs && node tests/browser-options.cjs && node tests/browser-cars.cjs';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
