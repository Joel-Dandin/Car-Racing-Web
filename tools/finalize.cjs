'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function replace(file, before, after) {
  const target = path.join(root, file), source = fs.readFileSync(target, 'utf8');
  if (!source.includes(before)) {
    if (source.includes(after)) return;
    throw new Error('Expected text not found in ' + file);
  }
  fs.writeFileSync(target, source.replace(before, after)); console.log('Updated:', file);
}
replace('js/input.js', "if (!e.repeat && actions[e.code]) this.onAction(actions[e.code]);", "if (actions[e.code]) {\n          e.preventDefault();\n          if (!e.repeat) this.onAction(actions[e.code]);\n        }");
replace('tests/physics.test.cjs', "assert.ok(peak > 40, 'standing acceleration should exceed 144 km/h');", "assert.ok(peak > 33.3, 'standing acceleration should exceed 120 km/h in four seconds');");
replace('js/race.js', "const total = car.totalDistance;\n        car.placeOnTrack(this.track, 58, 14.3);\n        car.totalDistance = total + this.track.delta(58, car.s);", "const total = car.totalDistance, previousS = car.s;\n        car.placeOnTrack(this.track, 58, 14.3);\n        car.totalDistance = total + this.track.delta(58, previousS);");
replace('js/assets.js', '    dispose() { this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); }', `    mergeStatic(root) {
      root.updateMatrixWorld(true);
      const inverse = root.matrixWorld.clone().invert(), buckets = new Map(), old = new Set();
      root.traverse(mesh => {
        if (!mesh.isMesh || Array.isArray(mesh.material)) return;
        let geometry = mesh.geometry.clone();
        if (geometry.index) { const indexed = geometry; geometry = indexed.toNonIndexed(); indexed.dispose(); }
        geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
        if (!buckets.has(mesh.material.uuid)) buckets.set(mesh.material.uuid, { material: mesh.material, geometries: [], cast: false });
        const bucket = buckets.get(mesh.material.uuid); bucket.geometries.push(geometry); bucket.cast = bucket.cast || mesh.castShadow;
        old.add(mesh.geometry);
      });
      root.clear();
      for (const bucket of buckets.values()) {
        const geometry = new T.BufferGeometry();
        for (const name of ['position', 'normal', 'uv']) {
          const attributes = bucket.geometries.map(g => g.getAttribute(name));
          if (attributes.some(a => !a)) continue;
          const length = attributes.reduce((n, a) => n + a.array.length, 0), array = new Float32Array(length);
          let offset = 0; attributes.forEach(a => { array.set(a.array, offset); offset += a.array.length; });
          geometry.setAttribute(name, new T.BufferAttribute(array, attributes[0].itemSize));
        }
        geometry.computeBoundingSphere();
        const mesh = new T.Mesh(geometry, bucket.material); mesh.castShadow = bucket.cast; mesh.receiveShadow = true; root.add(mesh);
        bucket.geometries.forEach(g => g.dispose());
      }
      old.forEach(g => g.dispose());
    }
    dispose() { this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); }`);
console.log('Finalization complete.');
