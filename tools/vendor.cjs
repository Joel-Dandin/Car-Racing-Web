'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'node_modules', 'three');
const destination = path.join(root, 'vendor');
fs.mkdirSync(destination, { recursive: true });
for (const [from, to] of [['build/three.min.js', 'three.min.js'], ['LICENSE', 'THREE-LICENSE.txt']]) {
  const file = path.join(source, from);
  if (!fs.existsSync(file)) throw new Error('Three.js is missing. Run npm install first.');
  fs.copyFileSync(file, path.join(destination, to));
}
console.log('Local Three.js runtime and MIT license are ready in vendor/.');
