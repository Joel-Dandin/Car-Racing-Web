'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, before, after) {
  const target = path.join(root, file), text = fs.readFileSync(target, 'utf8');
  if (!text.includes(before)) { if (text.includes(after)) return; throw new Error('Expected text missing in ' + file); }
  fs.writeFileSync(target, text.replace(before, after));
}
// Keep large decorative dunes and mountains away from the driveable road.
patch('js/renderer.js', 'x: -650 - random() * 1700', 'x: this.track.bounds.minX - 1000 - random() * 1700');
patch('js/renderer.js', "const dunes = []; for (let i = 0; i < 35; i++) dunes.push({ x: -750 + random() * 2200, z: -1700 + random() * 3100, y: -20, sx: 1.5 + random() * 2, sy: 0.15 + random() * 0.15, sz: 0.8 + random() * 2 });", "const dunes = []; for (let i = 0; i < 100; i++) {\n          const d = { x: -1100 + random() * 2700, z: -1900 + random() * 3500, y: -20, sx: 1.5 + random() * 2, sy: 0.15 + random() * 0.15, sz: 0.8 + random() * 2 };\n          if (this.track.project(d.x, d.z).distance > 115 * Math.max(d.sx, d.sz) + this.track.wall + 50) dunes.push(d);\n        }");
patch('js/ui.js', "this.el('pit-tire').addEventListener('change'", "this.el('pit-tire').addEventListener('change'");
patch('js/ui.js', "this.text('results-description', solo ? car.completedLaps", "this.text('results-description', solo ? race.track.displayName + ' · ' + car.completedLaps");
patch('js/main.js', "this.ui.setSettings(defaults); this.updateSettings(defaults); return;", "this.ui.setSettings(defaults); this.audio.setVolume(defaults.volume); this.updateSettings(defaults); return;");
patch('js/input.js', "KeyM: 'mute', KeyF: 'fullscreen'", "KeyM: 'mute', KeyO: 'options', KeyF: 'fullscreen'");
patch('index.html', '<button id="recover-button" class="small-action"', '<button id="race-options-button" class="small-action" title="Options (O)">OPTIONS <kbd>O</kbd></button><button id="race-pit-button" class="small-action touch-only" title="Request pit stop">BOX</button><button id="recover-button" class="small-action"');
patch('js/ui.js', "'options-button': 'options',", "'race-options-button': 'options', 'race-pit-button': 'pit',\n        'options-button': 'options',");
patch('index.html', '<div><dt>Recover / pause</dt>', '<div><dt>Options</dt><dd><kbd>O</kbd></dd></div><div><dt>Recover / pause</dt>');
const css = path.join(root, 'css/options.css');
const extra = '\n.touch-only{display:none}body.touch-device .touch-only{display:block}body.touch-device #recover-button{display:none}body.touch-device #race-options-button{font-size:7px;padding:6px}body.touch-device #race-options-button kbd{display:none}@media(max-width:560px){.race-actions #race-options-button kbd{display:none}.race-actions{gap:5px}.race-actions .small-action{font-size:7px;padding:6px}}\n';
if (!fs.readFileSync(css, 'utf8').includes('.touch-only{display:none}')) fs.appendFileSync(css, extra);
const packageFile = path.join(root, 'package.json'), pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
pkg.scripts.test = 'node --test tests/physics.test.cjs tests/session.test.cjs tests/input.test.cjs tests/tracks.test.cjs tests/tracks-wet.test.cjs';
pkg.scripts['test:browser'] = 'node tests/browser.cjs && node tests/browser-options.cjs';
pkg.scripts['test:browser:options'] = 'node tests/browser-options.cjs'; pkg.scripts.validate = 'node tools/validate.cjs';
fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n');
console.log('Updated circuit scenery placement, race options shortcut, touch pit action, and validation scripts.');
