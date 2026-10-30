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
patch('index.html', [
  ['Race eight physics-driven cars on the Azure Coast circuit.', 'Choose four circuits, forward/reverse layouts, and customizable race and car settings.'],
  ['  <link rel="stylesheet" href="css/styles.css">', '  <link rel="stylesheet" href="css/styles.css">\n  <link rel="stylesheet" href="css/options.css">'],
  ['  <script defer src="js/math.js"></script>', '  <script defer src="js/math.js"></script>\n  <script defer src="js/tracks.js"></script>'],
  ['8 cars · wheel-to-wheel racing', '1–8 cars · customizable racing'],
  ['      </div>\n      <button id="start-button"', '        <button class="mode-card" data-mode="practice" aria-pressed="false"><span class="mode-number">03</span><span><strong>FREE PRACTICE</strong><small>Open laps · optional traffic · learn the circuit</small></span><span class="mode-arrow">↗</span></button>\n      </div>\n      <div class="hero-extras"><span>4 CIRCUITS / 8 LAYOUTS</span><button id="options-button" class="button secondary">MORE OPTIONS <span>⚙</span></button></div>\n      <button id="start-button"'],
  ['      <div class="circuit-preview">', '      <div class="track-picker"><label for="setup-track">SELECT CIRCUIT</label><div><button id="track-previous" class="icon-button" aria-label="Previous circuit">‹</button><select id="setup-track"><option value="azure">Azure Coast</option><option value="dunes">Dune International</option><option value="alpine">Alpine Ring</option><option value="metro">Metro Harbour</option></select><button id="track-next" class="icon-button" aria-label="Next circuit">›</button></div></div>\n      <div class="circuit-preview">'],
  ['class="circuit-direction">↗ CLOCKWISE', 'class="circuit-direction" id="track-direction">↗ CLOCKWISE'],
  ['<p class="eyebrow">PORT AZURE / COASTAL CIRCUIT</p><h2>Azure Coast</h2>', '<p class="eyebrow" id="track-location">PORT AZURE / COASTAL CIRCUIT</p><h2 id="track-name">Azure Coast</h2>'],
  ['<span class="track-badge">AC</span>', '<span class="track-badge" id="track-badge">AC</span>'],
  ['<strong>25</strong><small>CORNERS</small>', '<strong id="track-corners">25</strong><small>CONTROL BENDS</small>'],
  ['<strong>2</strong><small>DRS ZONES</small>', '<strong id="track-drs">2</strong><small>DRS ZONES</small>'],
  ['      <div class="setup-grid">', '      <p id="track-description" class="track-description">The original coastal classic.</p>\n      <div class="setup-grid">\n        <label>DIRECTION<select id="setup-direction"><option value="forward">Original layout</option><option value="reverse">Reverse layout</option></select></label>\n        <label>GRID SIZE<select id="setup-opponents"><option value="7">8 cars / full grid</option><option value="5">6 cars</option><option value="3">4 cars</option><option value="1">2 cars / duel</option><option value="0">Solo</option></select></label>'],
  ['<option value="1">1 lap / quick race</option></select>', '<option value="1">1 lap / quick race</option><option value="20">20 laps / long race</option></select>'],
  ['<span>AZURE COAST</span><span id="hud-weather">', '<span id="hud-track-name">AZURE COAST</span><span id="hud-weather">'],
  ['<span>KM/H</span></div><div class="gear-box">', '<span id="hud-speed-unit">KM/H</span></div><div class="gear-box">'],
  ['<button id="pause-help-button" class="button secondary">', '<button id="pause-options-button" class="button secondary">DISPLAY & CONTROL OPTIONS</button><button id="pause-help-button" class="button secondary">'],
  ['  <dialog id="help-dialog"', `  <dialog id="options-dialog" class="modal options-modal">
    <button id="close-options" class="modal-close icon-button" aria-label="Close options">×</button>
    <p class="eyebrow">MAKE THE RACE YOURS</p><h2>YOUR RACE. YOUR RULES<span>.</span></h2>
    <p id="options-note">Race rules and car setup apply to the next session. Display and controls can also be changed while paused.</p>
    <div class="options-tabs" role="tablist" aria-label="Settings categories">
      <button id="tab-race" role="tab" data-options-tab="race" aria-controls="options-race" aria-selected="true">RACE</button>
      <button id="tab-car" role="tab" data-options-tab="car" aria-controls="options-car" aria-selected="false">CAR SETUP</button>
      <button id="tab-display" role="tab" data-options-tab="display" aria-controls="options-display" aria-selected="false">DISPLAY</button>
      <button id="tab-controls" role="tab" data-options-tab="controls" aria-controls="options-controls" aria-selected="false">CONTROLS</button>
    </div>
    <div id="options-race" class="options-page" role="tabpanel" aria-labelledby="tab-race">
      <div class="options-grid">
        <label>START POSITION<select id="setup-gridPosition" data-session-option><option value="front">Pole / front</option><option value="middle">Middle of the grid</option><option value="back">Last / back</option><option value="random">Random</option></select><small>Choose your place in the standing or rolling grid.</small></label>
        <label>START TYPE<select id="setup-startType" data-session-option><option value="standing">Standing / five lights</option><option value="rolling">Rolling / 60 km/h launch</option></select><small>Rolling starts release a grid already at speed.</small></label>
        <label>TIME OF DAY<select id="setup-timeOfDay" data-session-option><option value="day">Daylight</option><option value="sunset">Golden-hour sunset</option><option value="night">Night / circuit lighting</option></select><small>Pairs with dry or wet weather on every circuit.</small></label>
        <label>DAMAGE<select id="setup-damage" data-session-option><option value="full">Full / performance impact</option><option value="reduced">Reduced / 35% damage</option><option value="off">Off / practice friendly</option></select><small>Contact still pushes cars when collisions are enabled.</small></label>
        <label>TIRE WEAR<select id="setup-wearRate" data-session-option><option value="normal">Normal</option><option value="fast">3× / strategy challenge</option><option value="off">Off / unlimited grip life</option></select><small>Temperature and wet-surface grip still apply.</small></label>
      </div>
      <div class="option-checks">
        <label><input id="setup-fuelUse" type="checkbox" data-session-option checked><span><strong>Fuel consumption</strong><small>Burn fuel; pit refuelling replenishes the tank.</small></span></label>
        <label><input id="setup-penalties" type="checkbox" data-session-option checked><span><strong>Race time penalties</strong><small>Recovery +3s / extended track excursions +5s. Laps outside track limits remain invalid.</small></span></label>
        <label><input id="setup-collisions" type="checkbox" data-session-option checked><span><strong>Car-to-car collisions</strong><small>Disable for non-contact traffic. Barrier collisions still apply.</small></span></label>
      </div>
    </div>
    <div id="options-car" class="options-page hidden" role="tabpanel" aria-labelledby="tab-car">
      <div class="options-grid">
        <label>PLAYER LIVERY<select id="setup-livery" data-session-option><option value="lime">Apex Lime</option><option value="scarlet">Scarlet</option><option value="aqua">Aqua</option><option value="orange">Papaya</option><option value="violet">Violet</option><option value="silver">Silver</option></select><small>Original paint schemes; opponents retain their team colors.</small></label>
        <label>AERODYNAMIC SETUP<select id="setup-aero" data-session-option><option value="balanced">Balanced / all-round</option><option value="speed">Low drag / straight-line speed</option><option value="grip">High downforce / corner grip</option></select><small>Changes both aerodynamic drag and tire-loading downforce.</small></label>
        <label class="option-range">FRONT BRAKE BIAS <output for="setup-brakeBias" id="value-brakeBias">59%</output><input id="setup-brakeBias" type="range" min="54" max="65" step="1" value="59" data-session-option><small>54–65% front braking. More rearward bias changes corner-entry balance.</small></label>
      </div>
      <p class="options-info">Car setup applies to all entrants for a level playing field. Lap records are separated by track, direction, and physics-affecting options.</p>
    </div>
    <div id="options-display" class="options-page hidden" role="tabpanel" aria-labelledby="tab-display">
      <div class="options-grid">
        <label>CAMERA<select id="setup-camera"><option value="chase">Chase</option><option value="cockpit">Cockpit</option><option value="aerial">TV / aerial</option></select><small>Cycle during play with C.</small></label>
        <label>HUD DENSITY<select id="setup-hud"><option value="full">Full / all telemetry</option><option value="minimal">Minimal / focus on driving</option></select><small>Minimal keeps speed, timing, flags, and race controls.</small></label>
        <label>SPEED UNITS<select id="setup-units"><option value="kmh">Kilometers per hour</option><option value="mph">Miles per hour</option></select></label>
        <label class="option-range">FIELD OF VIEW OFFSET <output for="setup-fov" id="value-fov">0°</output><input id="setup-fov" type="range" min="-8" max="12" step="1" value="0"><small>Negative: closer view. Positive: wider view.</small></label>
      </div>
      <div class="option-checks">
        <label><input id="setup-racingLine" type="checkbox"><span><strong>Suggested racing line</strong><small>Green cruise / yellow prepare / red braking guidance. No auto-steering.</small></span></label>
        <label><input id="setup-ghost" type="checkbox" checked><span><strong>Time-attack ghost</strong><small>Replay the valid personal-best lap for the matching setup.</small></span></label>
        <label><input id="setup-minimap" type="checkbox" checked><span><strong>Track minimap</strong><small>Track position and nearby traffic.</small></span></label>
        <label><input id="setup-cameraShake" type="checkbox" checked><span><strong>Camera vibration & impact flash</strong><small>Surface feedback; reduced-motion preferences are respected.</small></span></label>
        <label><input id="setup-showFps" type="checkbox" checked><span><strong>FPS counter</strong><small>Monitor real-time rendering performance.</small></span></label>
      </div>
    </div>
    <div id="options-controls" class="options-page hidden" role="tabpanel" aria-labelledby="tab-controls">
      <div class="options-grid">
        <label class="option-range">STEERING RESPONSE <output for="setup-steeringResponse" id="value-steeringResponse">1.00×</output><input id="setup-steeringResponse" type="range" min="0.6" max="1.5" step="0.05" value="1"><small>Lower: smoother keyboard and touch inputs. Higher: quicker response.</small></label>
        <label class="option-range">GAMEPAD DEAD ZONE <output for="setup-gamepadDeadzone" id="value-gamepadDeadzone">12%</output><input id="setup-gamepadDeadzone" type="range" min="0.05" max="0.25" step="0.01" value="0.12"><small>Raise if the stick drifts; lower for finer inputs.</small></label>
      </div>
      <p class="options-info">Keyboard: WASD / arrows. Touch: arrows and pedals. Standard gamepad: left stick, RT / LT. Left and right retain the corrected steering direction.</p>
    </div>
    <div class="options-footer"><button id="reset-options" class="button secondary">RESET OPTIONS</button><button id="save-options" class="button primary">APPLY & CLOSE →</button></div>
  </dialog>
  <dialog id="help-dialog"`],
  ['Soft tires are fastest but wear sooner. Mediums are balanced.', 'Choose circuits and directions in the garage. More Options includes race rules, car setup, day/sunset/night, a racing-line aid, HUD, and steering response. Free Practice has unlimited laps with optional traffic. Soft tires are fastest but wear sooner. Mediums are balanced.']
]);
patch('js/ui.js', [
  ["this.bind(); this.setSettings(storage.settings()); this.drawMenuMap();", "this.bind(); this.setSettings(storage.settings()); this.setTrack(track);"],
  ["'start-button': 'start',", "'options-button': 'options', 'pause-options-button': 'options', 'close-options': 'closeOptions', 'save-options': 'closeOptions', 'reset-options': 'resetOptions',\n        'track-previous': 'previousTrack', 'track-next': 'nextTrack',\n        'start-button': 'start',"],
  ["for (const key of ['laps', 'difficulty', 'weather', 'tire', 'transmission', 'quality', 'assists'])", "for (const key of Object.keys(A.CONFIG.defaults).filter(key => key !== 'mode' && key !== 'volume'))"],
  ["      this.el('pit-tire').addEventListener", `      document.querySelectorAll('[data-options-tab]').forEach(button => button.addEventListener('click', () => this.optionsTab(button.dataset.optionsTab)));
      this.el('pit-tire').addEventListener`],
  ["['results-dialog', 'menu']])", "['results-dialog', 'menu'], ['options-dialog', 'closeOptions']])"],
  ["this.mode = mode === 'timeattack' ? 'timeattack' : 'race';", "this.mode = ['race', 'practice', 'timeattack'].includes(mode) ? mode : 'race';"],
  ["this.el('setup-difficulty').disabled = this.mode !== 'race';", "this.el('setup-opponents').disabled = this.mode === 'timeattack';\n      this.el('setup-difficulty').disabled = this.mode === 'timeattack';"],
  ["    setSettings(settings) {", "    setSettings(settings) {"],
  ["      this.selectMode(settings.mode);\n      for (const key of ['laps', 'difficulty', 'weather', 'tire', 'transmission', 'quality']) {\n        const select = this.el('setup-' + key), value = String(settings[key]);\n        select.value = Array.from(select.options).some(option => option.value === value) ? value : String(A.CONFIG.defaults[key]);\n      }\n      this.el('setup-assists').checked = settings.assists !== false;", `      settings = A.normalizeSettings(settings); this.selectMode(settings.mode);
      for (const key of Object.keys(A.CONFIG.defaults).filter(key => key !== 'mode' && key !== 'volume')) {
        const element = this.el('setup-' + key);
        if (element.type === 'checkbox') element.checked = settings[key];
        else element.value = String(settings[key]);
      }
      this.updateOptionValues();`],
  ["      return {\n        mode: this.mode, laps: Number(this.el('setup-laps').value),\n        difficulty: this.el('setup-difficulty').value, weather: this.el('setup-weather').value,\n        tire: this.el('setup-tire').value, assists: this.el('setup-assists').checked,\n        transmission: this.el('setup-transmission').value, quality: this.el('setup-quality').value,\n        volume: this.volume\n      };", `      const settings = { mode: this.mode, volume: this.volume };
      for (const [key, value] of Object.entries(A.CONFIG.defaults)) {
        if (key === 'mode' || key === 'volume') continue;
        const element = this.el('setup-' + key);
        settings[key] = typeof value === 'boolean' ? element.checked : typeof value === 'number' ? Number(element.value) : element.value;
      }
      return A.normalizeSettings(settings);`],
  ["settingsChanged() { this.updateMenuRecord(); this.onAction('settings', this.getSettings()); }", `settingsChanged() { this.updateOptionValues(); this.updateMenuRecord(); this.onAction('settings', this.getSettings()); }
    updateOptionValues() {
      for (const [key, format] of Object.entries({ brakeBias: n => n + '%', fov: n => (n > 0 ? '+' : '') + n + '°', steeringResponse: n => n.toFixed(2) + '×', gamepadDeadzone: n => Math.round(n * 100) + '%' })) this.text('value-' + key, format(Number(this.el('setup-' + key).value)));
    }
    optionsTab(tab) {
      document.querySelectorAll('[data-options-tab]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.optionsTab === tab)));
      for (const key of ['race', 'car', 'display', 'controls']) this.visible('options-' + key, key === tab);
    }
    showOptions(inSession) {
      document.querySelectorAll('[data-session-option]').forEach(element => element.disabled = inSession);
      this.text('options-note', inSession ? 'Display and controls apply now. Return to the garage to change race rules, livery, time of day, or car setup.' : 'All options apply to the next session and are saved locally.');
      this.optionsTab(inSession ? 'display' : 'race'); this.openDialog('options-dialog');
    }
    setTrack(track) {
      this.track = track; this.map = this.createMap(this.el('minimap'), false); this.menuMap = this.createMap(this.el('menu-track'), true); this.drawMenuMap();
      const d = track.definition;
      this.text('track-name', d.name); this.text('track-location', d.location + ' / ' + d.type); this.text('track-badge', d.short);
      this.text('track-length', (track.length / 1000).toFixed(2)); this.text('track-corners', track.cornerCount); this.text('track-drs', track.drsZones.length);
      this.text('track-direction', (track.direction === 'reverse' ? '↶ REVERSE / ' : '↗ ') + track.orientation);
      this.text('track-description', d.description); this.text('hud-track-name', d.name.toUpperCase());
      this.el('menu-track').setAttribute('aria-label', track.displayName + ' circuit layout');
      this.el('track-badge').style.color = d.accent; this.updateMenuRecord();
    }
    applyDisplay(settings) {
      document.body.classList.toggle('minimal-hud', settings.hud === 'minimal');
      document.body.classList.toggle('map-hidden', !settings.minimap);
      document.body.classList.toggle('no-camera-effects', !settings.cameraShake);
      this.visible('fps-counter', settings.showFps);
      this.text('hud-speed-unit', settings.units === 'mph' ? 'MPH' : 'KM/H');
    }`],
  ["['pause-dialog', 'help-dialog', 'results-dialog'])", "['pause-dialog', 'help-dialog', 'results-dialog', 'options-dialog'])"],
  ["this.closeDialogs(); document.body.classList.add('racing');", "this.closeDialogs(); document.body.classList.add('racing'); this.setTrack(race.track); this.applyDisplay(race.settings);"],
  ["this.text('lights-hint', 'Hold the throttle. Wait for lights out.');", "this.text('lights-hint', race.settings.startType === 'rolling' ? 'Rolling launch · 60 km/h at lights out.' : 'Hold the throttle. Wait for lights out.');"],
  ["race.settings.weather === 'wet' ? 'WET / 18°C' : 'DRY / 26°C'", "race.settings.weather === 'wet' ? 'WET / ' + (race.track.definition.temperature - 8) + '°C' : 'DRY / ' + race.track.definition.temperature + '°C'"],
  ["this.text('camera-label', 'CHASE CAM');", "this.text('camera-label', ({ chase: 'CHASE CAM', cockpit: 'COCKPIT', aerial: 'TV / AERIAL' })[race.settings.camera]);"],
  ["this.text('hud-speed', Math.round(car.speed * 3.6)", "this.text('hud-speed', Math.round(car.speed * (settings.units === 'mph' ? 2.236936 : 3.6))"],
  ["document.body.classList.remove('impact'); void document.body.offsetWidth; document.body.classList.add('impact');", "if (race.settings.cameraShake && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { document.body.classList.remove('impact'); void document.body.offsetWidth; document.body.classList.add('impact'); }"],
  ["for (let s = this.track.length - 235; s < this.track.length + 225; s += 4)", "for (let s = this.track.pit.entry; s < this.track.length + this.track.pit.exit; s += 4)"],
  ["if (s === this.track.length - 235)", "if (s === this.track.pit.entry)"],
  ["'TIME ATTACK · SESSION SUMMARY'", "(race.settings.mode === 'practice' ? 'FREE PRACTICE · SESSION SUMMARY' : 'TIME ATTACK · SESSION SUMMARY')"],
  ["'Azure Coast · ' + race.settings.laps", "race.track.displayName + ' · ' + race.settings.laps"],
  ["Math.round(car.topSpeed) + ' km/h'", "Math.round(car.topSpeed * (race.settings.units === 'mph' ? 0.621371 : 1)) + (race.settings.units === 'mph' ? ' mph' : ' km/h')"]
]);
