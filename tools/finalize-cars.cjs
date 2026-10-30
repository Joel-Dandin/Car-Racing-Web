'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, before, after) {
  const target = path.join(root, file), text = fs.readFileSync(target, 'utf8');
  if (!text.includes(before)) { if (text.includes(after)) return; throw new Error('Expected text missing: ' + file); }
  fs.writeFileSync(target, text.replace(before, after));
}
patch('tests/input.test.cjs', "for (const scenario of cases) test(scenario.name + ' steers the car in the requested screen direction', () => {", "for (const carType of ['formula', 'gt', 'prototype', 'touring', 'classic']) for (const scenario of cases) test(carType + ' / ' + scenario.name + ' steers the car in the requested screen direction', () => {");
patch('tests/input.test.cjs', "new A.Vehicle(A.CONFIG.teams[0], 0, track, A.CONFIG.defaults)", "new A.Vehicle(A.CONFIG.teams[0], 0, track, { ...A.CONFIG.defaults, carType })");
const pkgPath = path.join(root, 'package.json'), pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
if (!pkg.scripts.test.includes('cars-extra.test.cjs')) pkg.scripts.test += ' tests/cars-extra.test.cjs';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
let readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
readme = readme.replace('# APEX FORMULA · v1.1', '# APEX FORMULA · v1.2');
readme = readme.replace('An F1-inspired 3D open-wheel racer', 'An F1-inspired 3D racing game with open-wheel and closed-body cars');
readme = readme.replace('Four original circuits, forward and reverse layouts, physics-driven AI', 'Five selectable car classes, four original circuits, forward and reverse layouts, physics-driven AI');
const carSection = `## Car classes

Choose **Select Race Car** in the garage; arrows cycle through the five classes. The garage model, specifications, engine note, racing HUD, cockpit camera, ghost, and all opponents change with the selection. Car choice is saved locally and can be changed again after returning to the garage.

| Car | Type | Base power | Dry mass | Gears | Drive | Systems |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Apex Formula | Modern open wheel | 765 hp | 798 kg | 8 | RWD | ERS + DRS |
| Falcon GT | Wide-body coupe | 523 hp | 1,260 kg | 6 | RWD | Fixed wing, no hybrid boost |
| Vector Prototype | Endurance prototype | 624 hp | 970 kg | 7 | RWD | Hybrid boost, fixed wing |
| Pulse Touring | Compact hatchback | 315 hp | 1,120 kg | 6 | FWD | Turbo, no hybrid boost |
| Heritage GP | Vintage open wheel | 369 hp | 650 kg | 5 | RWD | Fixed wings, no hybrid boost |

These are **original fictional vehicles**, not real licensed car models. Every class has its own mass, yaw inertia, axle geometry, power, tire-grip scale, braking, drag/downforce, gear bands, RPM/redline, fuel use, collision capsule, and synthesized engine voice. The touring class applies engine drive to the front tires; other classes are rear-wheel drive. Models have exposed or enclosed bodywork, animated steering/wheels, visible wheel arches, wings, and class-specific silhouettes.

Opponents use the **same selected class**, with no mixed-class performance imbalance. You can still choose liveries, tires, aero presets, assists, and brake bias. ERS/boost and DRS controls show N/A or NO DRS on unsupported classes; touch buttons are disabled accordingly. Time-attack records and ghosts are isolated per class while old Formula records remain available. Base horsepower excludes hybrid boost. The relative handling labels are guidance, not measured real-world specifications.

All classes work in Grand Prix, Time Attack, Free Practice, pits, and both track directions. Pulse Touring is the most approachable choice; Formula and vintage GP reward careful throttle/brake inputs.

`;
if (!readme.includes('## Car classes')) readme = readme.replace('## Circuits', carSection + '## Circuits');
readme = readme.replace('Personal-best records are separated by track, direction, aero', 'Personal-best records are separated by car class, track, direction, aero');
readme = readme.replace('automatic/manual eight-speed gears', 'class-specific automatic/manual five-, six-, seven-, or eight-speed gears');
readme = readme.replace('ERS adds power while held under throttle', 'ERS (Formula) and hybrid boost (Prototype) add power while held under throttle');
readme = readme.replace('DRS is available in marked zones', 'Formula DRS is available in marked zones');
readme = readme.replace('| ERS boost | Hold Space |', '| ERS / hybrid boost (supported cars) | Hold Space |');
readme = readme.replace('| DRS | Hold Shift when available |', '| DRS (Formula only) | Hold Shift when available |');
readme = readme.replace('css/options.css            Circuit selector and options panels', 'css/options.css            Circuit selector and options panels\ncss/cars.css               Car picker and class HUD styling');
readme = readme.replace('js/tracks.js               Four original track definitions', 'js/tracks.js               Four original track definitions\njs/cars.js                 Five car class specifications and capabilities');
readme = readme.replace('js/assets.js                Procedural cars/textures and asset disposal', 'js/assets.js                Original Formula assets/textures and disposal\njs/car-models.js            GT, prototype, touring, vintage car models');
readme = readme.replace('assets/tracks/*.svg         Original maps generated from circuit samples', 'assets/tracks/*.svg         Original maps generated from circuit samples\nassets/cars/*.svg           Original class silhouette illustrations');
readme = readme.replace('tools/generate-assets.cjs   Regenerate branding and circuit SVGs', 'tools/generate-assets.cjs   Regenerate branding and circuit SVGs\ntools/generate-car-assets.cjs  Regenerate car silhouettes');
readme = readme.replace('Physics tests cover steering directions, car behavior', 'Physics tests cover every class\'s steering directions, car behavior');
readme = readme.replace('pause-time editing, and touch layouts', 'pause-time editing, all car models/capabilities, class ghosts, and touch layouts');
fs.writeFileSync(path.join(root, 'README.md'), readme);
console.log('Updated all-class steering coverage, additional car tests, and v1.2 documentation.');
