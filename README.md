# APEX FORMULA · v1.2

An F1-inspired 3D racing game with open-wheel and closed-body cars made with **HTML, CSS, JavaScript, and Three.js**. Five selectable car classes, four original circuits, forward and reverse layouts, physics-driven AI, and customizable race/car settings. All game geometry, textures, effects, branding, and audio are generated locally.

## Play

**Open `index.html` in your browser.** Keep `css/`, `js/`, `assets/`, and `vendor/` beside it. No build step or internet connection is required to play.

Alternatively, with Node.js:

```sh
npm start
```

Visit **http://localhost:8080**. Use a recent Chrome, Edge, Firefox, or Safari with WebGL and hardware acceleration enabled. On slower devices choose **Performance** graphics.

If dependencies or the local Three.js runtime are missing:

```sh
npm install
npm run assets
```

Installation needs internet; gameplay does not. `vendor/three.min.js` and its MIT license are bundled. No CDN, remote font, or downloaded audio is used during play.

## Car classes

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

## Circuits

Select the circuit and direction in the garage. The arrows beside the selector cycle through tracks.

| Circuit | Length | Character | Environment | DRS zones |
| --- | --- | --- | --- | --- |
| Azure Coast | 2.69 km | Balanced, technical | Coast, palms, ocean | 2 |
| Dune International | 3.58 km | High speed, overtaking | Desert, dunes, oasis | 3 |
| Alpine Ring | 3.04 km | Flowing, high-downforce | Forest and snowy mountain scenery | 2 |
| Metro Harbour | 2.61 km | Precise, stop-and-go | City skyline and urban surfaces | 1 |

Every circuit supports **forward and reverse**, with the start/finish, pit lane, AI, DRS, maps, lap timing, and ghosts generated for the selected direction. These are fictional tracks, not licensed real-world circuits. The displayed bend count is the number of spline control bends, not an official numbered-corner count. Roads are flat; mountain scenery does not imply a modeled elevation profile.

## Modes

- **Grand Prix:** selectable 1/3/5/10/20-lap races with 0/1/3/5/7 AI opponents, standing or 60 km/h rolling launches, front/middle/back/random grid position, three AI difficulties, race flags, penalties, and results.
- **Time Attack:** unlimited solo laps, local personal-best records, and an optional interpolated ghost of the matching record. End the session from the pause menu.
- **Free Practice:** unlimited laps with optional AI traffic. Learn a layout, try setups, and visit the pits without a lap-count finish.

## More Options

Open **More Options** in the garage. Settings are saved locally and grouped into four tabs.

### Race

- Start position and standing/rolling launch.
- Day, golden-hour sunset, or night lighting; dry/wet weather remains in the garage.
- Full/reduced/off damage; reduced damage applies 35% of normal accumulation.
- Normal/3×/off tire wear.
- Fuel consumption on/off.
- Race time penalties on/off. Invalid laps outside track limits remain invalid even with penalties disabled.
- Car collisions on/off. Barrier collisions remain active; disabling traffic collisions also removes AI avoidance of other cars.

### Car setup

- Six player liveries: Apex Lime, Scarlet, Aqua, Papaya, Violet, Silver.
- Balanced / low-drag / high-downforce aero. Low drag sacrifices corner loading for straight-line speed; high downforce adds grip and drag.
- Front brake bias between 54% and 65%.
- Garage settings include tire compound, automatic/manual gears, and TC+ABS assists.

Physics setup and race rules apply to **all cars**, avoiding an artificial player-only advantage. Personal-best records are separated by car class, track, direction, aero, brake bias, and rule/resource settings. Default Azure records from the earlier game retain their original key.

### Display

- Chase, cockpit, or TV/aerial camera; cycle in-race with C.
- Field-of-view offset.
- Full/minimal HUD, km/h or mph, optional minimap and FPS counter.
- Suggested racing line: green for flowing sections, yellow to prepare, red for upcoming tighter bends. It is advisory, not auto-steering or a guaranteed braking point.
- Optional time-attack ghost, camera vibration, and impact flash. Reduced-motion browser preferences are respected.

### Controls

- Steering response: 0.6×–1.5×. Lower is smoother; higher reacts faster.
- Standard-gamepad dead zone: 5%–25%.

**During a paused session**, Display & Control Options are editable immediately. Race rules, circuit, time of day, livery, and physical setup are locked until you return to the garage. Reset Options restores defaults while keeping your selected circuit/direction.

## Controls

| Action | Keyboard |
| --- | --- |
| Accelerate / brake | W / S or Up / Down |
| Steer left / right | A / D or Left / Right |
| ERS / hybrid boost (supported cars) | Hold Space |
| DRS (Formula only) | Hold Shift when available |
| Manual downshift / upshift | Q / E |
| Request / cancel pit stop | P |
| Manual pit limiter | L |
| Change camera | C |
| Rear view | Hold V |
| Recover car | R |
| Pause / resume | Escape |
| Open options | O |
| Racing guide | F1 |
| Mute / unmute | M |
| Fullscreen | F |

Hold brake while stationary to reverse. Release, stop, then accelerate to resume forward drive. Left/right inputs keep the corrected steering convention across keyboard, touch, and gamepad.

**Standard gamepad:** left stick steers; RT/LT accelerate/brake; A deploys ERS; B activates DRS; X changes camera; Y is rear view; LB/RB shift; Start pauses; Back recovers. Click into the game and press a controller button so the browser detects it.

**Touch:** use the on-screen arrows, pedals, ERS, and DRS. Landscape is recommended on phones. Options and circuit selection are also touch-compatible.

## Driving, physics, and pits

Physics runs at a **120 Hz fixed step** using two-axle tire forces and friction circles. Braking and cornering share grip. The model includes downforce/drag, weight transfer, speed-sensitive steering, class-specific automatic/manual five-, six-, seven-, or eight-speed gears, TC/ABS, engine braking, ERS deployment/regeneration, slipstream, tire temperature/wear, fuel use, damage, and capsule car collisions. AI anticipates curvature and braking distances, follows a line, avoids traffic, and selects passing lanes using the same vehicle model.

Brake mostly in a straight line before a tight corner, release brake pressure as you turn, and apply the throttle progressively. Full-lock steering can overwhelm the tires. Choose wets in rain; gravel has less grip. Softs are faster but wear sooner; mediums are balanced; hards last longer.

ERS (Formula) and hybrid boost (Prototype) add power while held under throttle and regenerates during braking. Formula DRS is available in marked zones, disabled in rain, and restricted in races from lap 2 to cars close to an opponent ahead. It is a sim-inspired approximation, not the complete official detection/regulation system.

Choose the next pit tire compound and press **P** before the pit entry near the final section. Auto-drive handles entry, the 80 km/h limiter, stopping, tire replacement, repairs, fuel/energy replenishment, and exit. Control returns after the merge. A late pit request carries over to the next lap.

Recovery invalidates the lap and adds 3 seconds in races when penalties are enabled. Extended fast excursions add 5 seconds. Valid lap timing requires forward circuit progress and checkpoints.

## Files

```text
index.html                 Garage, HUD, settings, guide, results
css/styles.css             Core responsive styling
css/options.css            Circuit selector and options panels
css/cars.css               Car picker and class HUD styling
js/config.js               Settings validation, vehicle/setup data
js/tracks.js               Four original track definitions
js/cars.js                 Five car class specifications and capabilities
js/math.js                  Math, timing, deterministic random helpers
js/circuit.js               Sampling, projections, directions, pits, DRS
js/physics.js               Tire forces, powertrain, resources, collisions
js/ai.js                    Racing lines, braking, overtaking, pit driving
js/input.js                 Keyboard/touch/gamepad controls
js/assets.js                Original Formula assets/textures and disposal
js/car-models.js            GT, prototype, touring, vintage car models
js/renderer.js              Themed worlds, cameras, weather, lighting
js/audio.js                 Web Audio engine, tire, opponent, race sound
js/storage.js               Validated saved settings and isolated records
js/race.js                  Grid, starts, lap timing, rules, pit service
js/ui.js                    Menus, maps, HUD, notifications, results
js/main.js                  Initialization, loop, switching, actions
assets/tracks/*.svg         Original maps generated from circuit samples
assets/cars/*.svg           Original class silhouette illustrations
vendor/                    Local Three.js runtime and MIT license
tools/serve.cjs             Local static HTTP server
tools/vendor.cjs            Restore bundled Three.js
tools/generate-assets.cjs   Regenerate branding and circuit SVGs
tools/generate-car-assets.cjs  Regenerate car silhouettes
tests/                     Physics, circuits, options, browser tests
```

Classic deferred scripts use `globalThis.Apex`, supporting direct `file://` execution without ES-module import restrictions. Development diagnostics are available through `Apex.game`. No Playwright dependency is needed to play.

## Validate and test

```sh
npm test
npm run test:browser
node tools/validate.cjs
```

Physics tests cover every class's steering directions, car behavior, all forward/reverse circuit geometry, AI laps, wet handling, pit service, race options, and record isolation. Browser tests cover original controls plus multi-track switching, options, persistent settings, pause-time editing, all car models/capabilities, class ghosts, and touch layouts. Screenshots are written to `tests/artifacts/`.

Browser tests use Playwright with an installed Chromium/Chrome/Edge. Set `BROWSER_PATH` if necessary, or run `npx playwright install chromium`. Internet is required only for installation.

## Troubleshooting

- **Graphics cannot start:** enable WebGL/hardware acceleration; try a current browser and Performance graphics. Keep every linked file with `index.html`.
- **No sound:** click Lights Out or the sound icon to unlock audio; check mute and pause-menu volume.
- **Low FPS:** choose Balanced/Performance graphics and close GPU-heavy tabs.
- **Keys stop responding:** close dialogs and move focus away from select/input controls. Resume after returning focus; the game pauses on window blur.
- **Records/settings do not persist:** allow local storage. Private or restrictive `file://` policies can disable it; the game continues without persistence. `npm start` provides a stable localhost origin.
- **Old interface after updates:** hard-reload with Ctrl+F5.
- **Pit request seems inactive:** auto-drive starts at the track's pit entry, not immediately when P is pressed.

## Scope and credits

This is a **sim-inspired arcade game**, not a professional F1 simulator. It does not include licensed teams/circuits, online multiplayer, championship management, full suspension/CFD, exact F1 sporting rules, or a complete pace-lap simulation. Rolling starts release cars at speed after the countdown. Night driving assistance and pit refuelling are gameplay features, not current F1 rules or car equipment.

Original geometry, textures, track layouts, branding, and sound are generated locally. Three.js is MIT-licensed (`vendor/THREE-LICENSE.txt`). Playwright is development-only. APEX FORMULA is independently made and is not affiliated with Formula 1, the FIA, or racing teams.
