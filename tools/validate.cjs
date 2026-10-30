'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let checked = 0;
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  const file = match[1];
  if (/^(https?:|data:|mailto:)/.test(file)) throw new Error('Unexpected external runtime asset: ' + file);
  if (!fs.existsSync(path.join(root, file))) throw new Error('Missing linked file: ' + file);
  checked++;
}
for (const name of fs.readdirSync(path.join(root, 'js'))) {
  if (!name.endsWith('.js')) continue;
  new vm.Script(fs.readFileSync(path.join(root, 'js', name), 'utf8'), { filename: name });
  console.log('Syntax OK:', 'js/' + name);
}
const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
if (ids.length !== new Set(ids).size) throw new Error('Duplicate HTML id.');
console.log('PASS:', checked, 'local file references,', ids.length, 'unique interface IDs, and all game script syntax.');
