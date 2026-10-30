'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, edits) {
  const target = path.join(root, file); let text = fs.readFileSync(target, 'utf8');
  for (const [before, after] of edits) {
    if (!text.includes(before)) { if (text.includes(after)) continue; throw new Error('Expected text missing in ' + file + ': ' + before.slice(0, 85)); }
    text = text.replace(before, after);
  }
  fs.writeFileSync(target, text); console.log('Updated:', file);
}
patch('index.html', [
  ['  <link rel="stylesheet" href="css/options.css">', '  <link rel="stylesheet" href="css/options.css">\n  <link rel="stylesheet" href="css/cars.css">'],
  ['  <script defer src="js/tracks.js"></script>', '  <script defer src="js/tracks.js"></script>\n  <script defer src="js/cars.js"></script>'],
  ['  <script defer src="js/assets.js"></script>', '  <script defer src="js/assets.js"></script>\n  <script defer src="js/car-models.js"></script>'],
  ['      <div class="track-picker">', `      <section class="car-picker" aria-label="Race car selection">
        <div class="car-picker-label"><label for="setup-carType">SELECT RACE CAR</label><span id="car-class-badge">F1</span></div>
        <div class="car-picker-controls"><button id="car-previous" class="icon-button" aria-label="Previous car class">‹</button><select id="setup-carType" data-session-option><option value="formula">Apex Formula / open wheel</option><option value="gt">Falcon GT / coupe</option><option value="prototype">Vector Prototype / endurance</option><option value="touring">Pulse Touring / hatchback</option><option value="classic">Heritage GP / vintage</option></select><button id="car-next" class="icon-button" aria-label="Next car class">›</button></div>
        <div class="car-summary"><img id="car-art" src="assets/cars/formula.svg" alt="Apex Formula car silhouette" width="140" height="82"><div><p id="car-category">MODERN OPEN WHEEL</p><strong id="car-name">Apex Formula</strong><span id="car-engine">V6 TURBO HYBRID</span></div></div>
        <p id="car-description" class="car-description">The original flagship.</p>
        <div class="car-specs"><div><strong id="car-power">765</strong><small>BASE HP</small></div><div><strong id="car-mass">798</strong><small>KG / DRY</small></div><div><strong id="car-gears">8</strong><small>GEARS</small></div><div><strong id="car-drive">RWD</strong><small>DRIVETRAIN</small></div></div>
        <div class="car-features" id="car-features"></div><p class="car-picker-note">Single-class races · opponents use your selected car type</p>
      </section>
      <div class="track-picker">`],
  ['<div class="status-title">CAR TELEMETRY <span', '<div class="status-title"><span id="hud-class-name">FORMULA</span> <span'],
  ['<div class="ers-row"><span>ERS <kbd>SPACE</kbd></span>', '<div class="ers-row" id="energy-row"><span id="energy-label">ERS <kbd>SPACE</kbd></span>'],
  ['<p class="options-info">Car setup applies to all entrants', '<p class="options-info">Select a car class in the garage. GT, touring, and vintage cars have no ERS or DRS; the prototype has hybrid boost and a fixed wing. Car setup applies to all entrants'],
  ['Feel the downforce. Own the next corner.', 'Choose your machine. Own the next corner.'],
  ['4 CIRCUITS / 8 LAYOUTS', '5 CAR CLASSES / 8 LAYOUTS'],
  ['Choose circuits and directions in the garage.', 'Choose a car class, circuit, and direction in the garage. Modern Formula, GT coupe, endurance prototype, touring hatchback, and vintage GP have different physics and gearboxes. Opponents race the same class.']
]);
patch('js/ui.js', [
  ["'track-previous': 'previousTrack', 'track-next': 'nextTrack',", "'car-previous': 'previousCar', 'car-next': 'nextCar',\n        'track-previous': 'previousTrack', 'track-next': 'nextTrack',"],
  ["      this.updateOptionValues();\n      this.volume", "      this.updateOptionValues(); this.updateCarSelection();\n      this.volume"],
  ["settingsChanged() { this.updateOptionValues();", "settingsChanged() { this.updateCarSelection(); this.updateOptionValues();"],
  ["    updateOptionValues() {", `    updateCarSelection() {
      const definition = A.getCar(this.el('setup-carType').value), spec = definition.spec;
      this.text('car-class-badge', definition.short); this.text('car-name', definition.name); this.text('car-category', definition.category);
      this.text('car-description', definition.description); this.text('car-engine', definition.engine);
      this.text('car-power', Math.round(spec.enginePower / 745.7)); this.text('car-mass', spec.mass);
      this.text('car-gears', spec.gears.length); this.text('car-drive', definition.drive);
      const art = this.el('car-art'); art.src = 'assets/cars/' + definition.id + '.svg'; art.alt = definition.name + ' car silhouette';
      const features = this.el('car-features'); features.replaceChildren();
      definition.features.forEach(text => { const tag = document.createElement('span'); tag.textContent = text; features.append(tag); });
      this.el('car-class-badge').style.color = definition.accent;
      const transmission = this.el('setup-transmission'); transmission.options[0].textContent = 'Automatic / ' + spec.gears.length + '-speed';
      transmission.options[1].textContent = 'Manual / Q & E';
    }
    updateOptionValues() {`],
  ["      this.text('hud-assists',", "      this.text('hud-class-name', race.player.definition.short + ' TELEMETRY');\n      this.text('hud-assists',"],
  ["const rev = M.clamp((car.rpm - 6000) / 6300, 0, 1);", "const rev = M.clamp((car.rpm - car.spec.redline * 0.5) / (car.spec.redline * 0.45), 0, 1);"],
  ["this.el('ers-meter').style.width = car.battery * 100 + '%'; this.text('hud-ers', Math.round(car.battery * 100) + '%');", "this.el('energy-row').classList.toggle('unavailable', !car.spec.supportsBoost);\n      this.el('energy-row').title = car.spec.supportsBoost ? 'Hybrid boost — hold Space while accelerating' : 'This car has no hybrid boost';\n      this.el('ers-meter').style.width = car.spec.supportsBoost ? car.battery * 100 + '%' : '0%'; this.text('hud-ers', car.spec.supportsBoost ? Math.round(car.battery * 100) + '%' : 'N/A');"],
  ["drs.title = car.drs ?", "drs.classList.toggle('unsupported', !car.spec.supportsDrs);\n      drs.title = !car.spec.supportsDrs ? 'This car has no movable DRS wing' : car.drs ?"],
  ["race.track.displayName + ' · ' + race.settings.laps", "race.track.displayName + ' · ' + car.definition.name + ' · ' + race.settings.laps"],
  ["solo ? race.track.displayName + ' · ' + car.completedLaps", "solo ? race.track.displayName + ' · ' + car.definition.name + ' · ' + car.completedLaps"]
]);
patch('js/renderer.js', [
  ["this.showroomLivery = 'lime';", "this.showroomLivery = 'lime'; this.showroomType = 'formula'; this.ghostType = 'formula';"],
  ["this.showroomLivery !== this.options.livery", "(this.showroomLivery !== this.options.livery || this.showroomType !== this.options.carType)"],
  ["this.assets.car({ ...A.CONFIG.teams[0], color: paint.color, accent: paint.accent });", "this.assets.car({ ...A.CONFIG.teams[0], color: paint.color, accent: paint.accent }, false, this.options.carType);"],
  ["this.showroomLivery = this.options.livery;", "this.showroomLivery = this.options.livery; this.showroomType = this.options.carType;"],
  ["const model = this.assets.car(car.team);", "const model = this.assets.car(car.team, false, car.carType);"],
  ["      this.applyOptions(race.settings);", "      this.applyOptions(race.settings);\n      if (this.ghostType !== race.settings.carType) {\n        this.assets.release(this.ghostModel); this.ghostModel = this.assets.car({ ...A.CONFIG.teams[0], color: '#80d9ff', accent: '#bedfff' }, true, race.settings.carType);\n        this.ghostModel.visible = false; this.scene.add(this.ghostModel); this.ghostType = race.settings.carType;\n      }"],
  ["const rear = input.rearView ? -1 : 1;", "const rear = input.rearView ? -1 : 1, view = car.definition.camera;"],
  ["this.cameraGoal.set(car.x + fx * 0.04, 1.31, car.z + fz * 0.04);", "this.cameraGoal.set(car.x + fx * view.forward, view.height, car.z + fz * view.forward);"],
  ["this.models[0].userData.body.visible = !input.rearView;", "this.models[0].userData.body.visible = ['formula', 'classic'].includes(car.definition.model) && !input.rearView;"],
  ["const distance = 9.1 + Math.min(2.4, car.speed * 0.027);", "const distance = view.chaseDistance + Math.min(2.4, car.speed * 0.027);"],
  ["3.9 + car.speed * 0.006", "view.chaseHeight + car.speed * 0.006"],
  ["this.camera.lookAt(0, 0.55, 0);", "this.camera.lookAt(0, this.showroomType === 'touring' ? 0.73 : this.showroomType === 'gt' ? 0.66 : 0.55, 0);"]
]);
patch('js/main.js', [
  ["      if (action === 'nextTrack'", "      if (action === 'nextCar' || action === 'previousCar') {\n        if (race.state !== 'menu') return;\n        const ids = Object.keys(A.CARS), current = this.ui.getSettings(), index = ids.indexOf(current.carType);\n        current.carType = ids[(index + (action === 'nextCar' ? 1 : ids.length - 1)) % ids.length];\n        this.ui.setSettings(current); this.updateSettings(current); return;\n      }\n      if (action === 'nextTrack'"],
  ["'Math', 'TRACKS', 'Storage'", "'Math', 'TRACKS', 'CARS', 'Storage'"]
]);
