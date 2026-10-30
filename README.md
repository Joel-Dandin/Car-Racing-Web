# APEX FORMULA

A standalone, F1-inspired 3D open-wheel racing game made with **HTML, CSS, JavaScript, and Three.js**. All cars, track meshes, surface textures, signs, effects, and sound are generated locally. No build step, account, or online asset service is needed to play.

## Play

**Double-click `index.html`** or open it in a current Chrome, Edge, Firefox, or Safari browser. Keep `css/`, `js/`, `assets/`, and `vendor/` beside it. Enable hardware acceleration/WebGL if the graphics cannot start.

Alternatively, with Node.js installed:

```sh
npm start
```

Then visit **http://localhost:8080**. The static server listens only on localhost. Set the `PORT` environment variable to use another port.

Three.js is already included at `vendor/three.min.js`, with its MIT license. If that folder is missing, restore it with:

```sh
npm install
npm run assets
```

Internet access is needed only when installing dependencies, not while playing. There are no CDN requests or remote fonts in the game.

## What is included

- **Grand Prix:** eight cars, five-light standing starts, selectable 1/3/5/10-lap races, three AI difficulty levels, lap/sector timing, classification, flags, track-limit penalties, recovery, and results.
- **Time attack:** unlimited laps, locally saved personal-best laps and interpolated ghost replay, separate dry/wet and assisted/unassisted records. End the session from the pause menu.
- **Vehicle physics:** a 120 Hz fixed-step, two-axle tire-force model with friction circles, aerodynamic drag/downforce, speed-sensitive steering, load transfer, TC/ABS assists, an eight-speed automatic/manual transmission, engine braking, ERS deployment/regeneration, slipstream, and DRS.
- **Opponents:** use the same car physics; anticipate corners and braking distances, follow a racing line, avoid traffic, choose overtaking lanes, and request service when necessary.
- **Car management:** tire compounds, temperature and wear, fuel use, collision damage, reduced performance from damage, and optional pit limiter.
- **Pit stops:** select the next tire compound and request a stop. Auto-drive handles the entry, 80 km/h limiter, stopping in the box, tire replacement, repairs, refuelling/recharging, and pit exit. Player control returns after the merge.
- **Original assets:** procedural Formula cars with exposed rotating wheels, suspension, front/rear wings, movable DRS flap, helmet, cockpit, halo, brake discs, number decals, and rear lights; a 2.69 km coastal circuit with 25 spline control corners, curbs, runoff, barriers, pit buildings/crew, grandstands, trees, ocean, mountains, and track signs.
- **Presentation:** three cameras, rear-view key, live dashboard, telemetry, minimap, responsive touch controls, gamepad support, synthesized engine/opponent/tire/weather/impact audio, fullscreen, pause, and graphics quality settings.

This is a **sim-inspired arcade racer**, not a professional F1 simulator. It does not include real licensed teams, championship management, full suspension/aero CFD, official sporting regulations, or multiplayer. Pit refuelling is a gameplay feature, not a representation of current F1 race rules.

## Controls

| Action | Keyboard |
| --- | --- |
| Accelerate / brake | W / S or Up / Down |
| Steer | A / D or Left / Right |
| ERS boost | Hold Space |
| DRS | Hold Shift when available |
| Manual downshift / upshift | Q / E |
| Request / cancel pit stop | P |
| Manual pit limiter | L |
| Change camera | C |
| Rear view | Hold V |
| Recover to circuit | R |
| Pause / resume | Escape |
| Racing guide | F1 |
| Mute / unmute | M |
| Fullscreen | F |

Hold brake at a standstill for a moment to engage reverse. Release brake, stop, and use the accelerator to return to forward drive.

**Standard gamepad:** left stick steers; RT accelerates; LT brakes; A deploys ERS; B activates DRS; X changes camera; Y is rear view; LB/RB shift; Start pauses; Back recovers. Click into the game and press a controller button so the browser detects it.

**Touch:** use the on-screen arrows and pedals; ERS and DRS can be held alongside the accelerator. Landscape is recommended on phones.

## Driving tips

1. Brake before a tight corner while the car is straight. Ease off the brake as you turn, then apply the throttle progressively.
2. Holding a steering key gives increasingly strong steering. Tap or pulse it for fast bends instead of holding full lock.
3. TC and ABS help manage grip but do not auto-steer. Turn them off for a more demanding handling model.
4. Wets are best in rain; soft tires offer more grip but wear faster. Gravel has much less grip.
5. ERS works under throttle and regenerates while braking. DRS is restricted to marked zones; Grand Prix eligibility starts on lap 2 with a close car ahead. Rain disables it.
6. Request a pit before reaching the final section of the circuit. Requests made after entry carry over to the next lap.
7. Recovery invalidates the lap and adds 3 seconds in races. Extended high-speed excursions add 5 seconds. Lap timing requires forward circuit progress and checkpoints.

## Files

```text
index.html             Garage, HUD, controls, and dialogs
css/styles.css         Responsive styling
js/config.js           Vehicle, teams, track, tires, and defaults
js/math.js             Math, random, and timing helpers
js/circuit.js          Track sampling, nearest projection, pits, DRS
js/physics.js          Tire forces, powertrain, resources, collisions
js/ai.js               AI driving and traffic decisions
js/input.js            Keyboard, gamepad, touch, focus handling
js/assets.js           Procedural models and textures
js/renderer.js         World, scenery, cameras, weather, effects
js/audio.js            Web Audio sound synthesis
js/storage.js          Local settings, records, and ghosts
js/race.js             Starts, laps, sectors, rules, pits, sessions
js/ui.js               Menu, live HUD, maps, notifications, results
js/main.js             Initialization, game loop, and actions
assets/                Original SVG branding and circuit artwork
vendor/                Local Three.js runtime and license
tools/serve.cjs         Dependency-free local HTTP server
tools/vendor.cjs        Restore the local Three.js runtime
tools/generate-assets.cjs  Regenerate original SVG assets
tests/                 Physics and browser integration tests
```

Scripts use classic deferred JavaScript instead of ES-module imports so `file://` execution works. `globalThis.Apex` is the shared namespace; the active game is available as `Apex.game` for development/diagnostics.

## Tests and development

```sh
npm install
npm test
npm run test:browser
```

Browser tests use Playwright with an installed Chromium/Chrome/Edge browser. If needed, set `BROWSER_PATH` to the browser executable, or install a test browser with `npx playwright install chromium`. Test screenshots are written to `tests/artifacts/`. The game's runtime has no Playwright dependency.

## Troubleshooting

- **Black screen / graphics error:** use a modern browser with WebGL and hardware acceleration; try Performance graphics. The loading error panel reports missing modules or graphics failures.
- **No sound:** click Lights Out or the sound button; browsers require user interaction before audio can start. Check mute and the volume slider in the pause menu.
- **Low frame rate:** choose Balanced or Performance graphics, close GPU-heavy tabs, and reduce display resolution. Physics uses bounded fixed steps and pauses on focus loss.
- **Unresponsive driving keys:** close any dialog and move focus away from a select/input. Click the canvas and resume. The game pauses when the window loses focus.
- **Records not saved:** allow local storage. Private browsing or restrictive `file://` policies may disable persistence; the game still runs. Use `npm start` for a consistent localhost origin.
- **Pit request not taking over immediately:** auto-drive starts at the marked pit entry near the final section, not when P is pressed.

## Credits

Original game code, geometry, textures, branding, and synthesized sound created for this project. Three.js is used under its MIT license (`vendor/THREE-LICENSE.txt`). Playwright is a development-only testing dependency. APEX FORMULA is independently made and is not affiliated with Formula 1, the FIA, or any racing team.
