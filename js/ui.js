(function (A) {
  'use strict';
  const M = A.Math;
  class UI {
    constructor(track, storage, onAction) {
      this.track = track; this.storage = storage; this.onAction = onAction;
      this.elements = new Map(); this.mode = 'race'; this.volume = 0.55;
      this.toastUntil = 0; this.goUntil = 0; this.lastBoard = 0; this.boardRows = new Map();
      this.sectors = [null, null, null]; this.lastSectorLap = -1;
      this.revLights = []; this.dashboard = document.querySelector('.dashboard');
      for (let i = 0; i < 15; i++) {
        const light = document.createElement('i');
        light.style.setProperty('--rev-color', i < 5 ? '#78e56d' : i < 10 ? '#ffd34c' : '#92a8ff');
        this.el('rev-lights').append(light); this.revLights.push(light);
      }
      this.map = this.createMap(this.el('minimap'), false);
      this.menuMap = this.createMap(this.el('menu-track'), true);
      this.bind(); this.setSettings(storage.settings()); this.setTrack(track);
    }
    el(id) {
      if (!this.elements.has(id)) {
        const element = document.getElementById(id);
        if (!element) throw new Error('Missing interface element: #' + id);
        this.elements.set(id, element);
      }
      return this.elements.get(id);
    }
    text(id, value) {
      const element = this.el(id), text = String(value);
      if (element.textContent !== text) element.textContent = text;
    }
    visible(id, visible) { this.el(id).classList.toggle('hidden', !visible); }
    bind() {
      const actions = {
        'race-options-button': 'options', 'race-pit-button': 'pit',
        'options-button': 'options', 'pause-options-button': 'options', 'close-options': 'closeOptions', 'save-options': 'closeOptions', 'reset-options': 'resetOptions',
        'car-previous': 'previousCar', 'car-next': 'nextCar',
        'track-previous': 'previousTrack', 'track-next': 'nextTrack',
        'start-button': 'start', 'sound-button': 'mute', 'help-button': 'help',
        'fullscreen-button': 'fullscreen', 'camera-button': 'camera', 'pause-button': 'pause',
        'recover-button': 'reset', 'pit-button': 'pit', 'resume-button': 'resume',
        'pause-help-button': 'help', 'restart-button': 'restart', 'end-session-button': 'endSession',
        'quit-button': 'menu', 'close-help': 'closeHelp', 'help-done-button': 'closeHelp',
        'race-again-button': 'restart', 'results-menu-button': 'menu', 'brand-home': 'home'
      };
      for (const [id, action] of Object.entries(actions)) this.el(id).addEventListener('click', event => {
        event.preventDefault(); this.onAction(action);
      });
      document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
        this.selectMode(button.dataset.mode); this.settingsChanged();
      }));
      for (const key of Object.keys(A.CONFIG.defaults).filter(key => key !== 'mode' && key !== 'volume')) {
        this.el('setup-' + key).addEventListener('change', () => {
          if (key === 'weather') {
            const wet = this.el('setup-weather').value === 'wet';
            if (wet) this.el('setup-tire').value = 'wet';
            else if (this.el('setup-tire').value === 'wet') this.el('setup-tire').value = 'medium';
          }
          this.settingsChanged();
        });
      }
      document.querySelectorAll('[data-options-tab]').forEach(button => button.addEventListener('click', () => this.optionsTab(button.dataset.optionsTab)));
      this.el('pit-tire').addEventListener('change', () => this.onAction('pitCompound', this.el('pit-tire').value));
      this.el('volume-slider').addEventListener('input', () => {
        this.volume = Number(this.el('volume-slider').value); this.onAction('volume', this.volume);
      });
      for (const [id, action] of [['pause-dialog', 'resume'], ['help-dialog', 'closeHelp'], ['results-dialog', 'menu'], ['options-dialog', 'closeOptions']]) {
        this.el(id).addEventListener('cancel', event => { event.preventDefault(); this.onAction(action); });
      }
      this.el('track-length').textContent = (this.track.length / 1000).toFixed(2);
    }
    selectMode(mode) {
      this.mode = ['race', 'practice', 'timeattack'].includes(mode) ? mode : 'race';
      document.querySelectorAll('[data-mode]').forEach(button => {
        const selected = button.dataset.mode === this.mode;
        button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
      });
      this.el('setup-laps').disabled = this.mode !== 'race';
      this.el('setup-opponents').disabled = this.mode === 'timeattack';
      this.el('setup-difficulty').disabled = this.mode === 'timeattack';
    }
    setSettings(settings) {
      settings = A.normalizeSettings(settings); this.selectMode(settings.mode);
      for (const key of Object.keys(A.CONFIG.defaults).filter(key => key !== 'mode' && key !== 'volume')) {
        const element = this.el('setup-' + key);
        if (element.type === 'checkbox') element.checked = settings[key];
        else element.value = String(settings[key]);
      }
      this.updateOptionValues(); this.updateCarSelection();
      this.volume = M.clamp(Number.isFinite(Number(settings.volume)) ? Number(settings.volume) : 0.55, 0, 1);
      this.el('volume-slider').value = String(this.volume); this.updateMenuRecord();
    }
    getSettings() {
      const settings = { mode: this.mode, volume: this.volume };
      for (const [key, value] of Object.entries(A.CONFIG.defaults)) {
        if (key === 'mode' || key === 'volume') continue;
        const element = this.el('setup-' + key);
        settings[key] = typeof value === 'boolean' ? element.checked : typeof value === 'number' ? Number(element.value) : element.value;
      }
      return A.normalizeSettings(settings);
    }
    settingsChanged() { this.updateCarSelection(); this.updateOptionValues(); this.updateMenuRecord(); this.onAction('settings', this.getSettings()); }
    updateCarSelection() {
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
    }
    updateMenuRecord() {
      const record = this.storage.best(this.getSettings());
      this.text('menu-best', record ? M.time(record.time) : '--:--.---');
      this.text('record-label', record ? 'PERSONAL BEST' : 'SET THE PACE');
    }
    setSound(muted, supported = true) {
      const button = this.el('sound-button');
      button.setAttribute('aria-pressed', String(muted));
      button.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
      button.title = supported ? (muted ? 'Unmute sound (M)' : 'Mute sound (M)') : 'Audio unavailable in this browser';
      button.style.opacity = supported ? '1' : '0.4';
    }
    openDialog(id) {
      const dialog = this.el(id); if (!dialog.open) dialog.showModal();
    }
    closeDialog(id) { const dialog = this.el(id); if (dialog.open) dialog.close(); }
    closeDialogs() { for (const id of ['pause-dialog', 'help-dialog', 'results-dialog', 'options-dialog']) this.closeDialog(id); }
    showGarage() {
      this.closeDialogs(); document.body.classList.remove('racing');
      document.querySelectorAll('[data-session-option]').forEach(element => element.disabled = false);
      this.visible('main-menu', true); this.visible('race-hud', false); this.visible('touch-controls', false);
      this.visible('toast', false); this.visible('pit-panel', false); this.visible('start-lights', false);
      this.updateMenuRecord(); this.el('start-button').focus({ preventScroll: true });
    }
    startRace(race) {
      this.closeDialogs(); document.body.classList.add('racing'); this.setTrack(race.track); this.applyDisplay(race.settings);
      this.visible('main-menu', false); this.visible('race-hud', true); this.visible('touch-controls', true);
      this.visible('toast', false); this.visible('pit-panel', false);
      this.visible('start-lights', true); this.el('start-lights').classList.remove('go');
      this.text('start-caption', 'GET READY'); this.text('lights-hint', race.settings.startType === 'rolling' ? 'Rolling launch · 60 km/h at lights out.' : 'Hold the throttle. Wait for lights out.');
      this.el('start-lights').querySelectorAll('i').forEach(light => light.classList.remove('lit'));
      this.el('pit-tire').value = race.settings.tire;
      this.visible('end-session-button', race.settings.mode !== 'race');
      this.text('hud-class-name', race.player.definition.short + ' TELEMETRY');
      this.text('hud-assists', race.settings.assists ? 'TC / ABS' : 'NO ASSISTS');
      this.text('hud-weather', race.settings.weather === 'wet' ? 'WET / ' + (race.track.definition.temperature - 8) + '°C' : 'DRY / ' + race.track.definition.temperature + '°C');
      this.text('camera-label', ({ chase: 'CHASE CAM', cockpit: 'COCKPIT', aerial: 'TV / AERIAL' })[race.settings.camera]); this.goUntil = 0; this.toastUntil = 0;
      this.sectors = [null, null, null]; this.lastSectorLap = -1;
      this.boardRows.clear(); this.el('leaderboard-rows').replaceChildren();
      race.cars.forEach(car => this.createBoardRow(car)); this.lastBoard = -1000;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      this.update(race, 0);
    }
    createBoardRow(car) {
      const row = document.createElement('div'); row.className = 'leader-row' + (car.isPlayer ? ' you' : '');
      const position = document.createElement('span'); position.className = 'leader-position';
      const line = document.createElement('i'); line.className = 'team-line'; line.style.backgroundColor = car.team.color;
      const name = document.createElement('span'); name.className = 'leader-name'; name.textContent = car.team.name;
      const gap = document.createElement('span'); gap.className = 'leader-gap';
      row.append(position, line, name, gap); this.el('leaderboard-rows').append(row);
      this.boardRows.set(car.id, { row, position, gap });
    }
    toast(message, tone = 'neutral', duration = 4) {
      this.text('toast', message); this.el('toast').className = 'toast' + (tone === 'warning' ? ' warning' : tone === 'best' ? ' best' : '');
      this.toastUntil = performance.now() + duration * 1000;
    }
    event(type, data, race) {
      if (type === 'light') this.el('start-lights').querySelectorAll('i').forEach((light, i) => light.classList.toggle('lit', i < data));
      if (type === 'go') {
        this.el('start-lights').classList.add('go'); this.text('start-caption', 'LIGHTS OUT!');
        this.text('lights-hint', 'Chase the limit.'); this.goUntil = performance.now() + 1700;
      }
      if (type === 'message') this.toast(data.text, data.tone);
      if (type === 'sector') {
        this.sectors[data.index] = data;
        this.toast('SECTOR ' + (data.index + 1) + ' · ' + data.duration.toFixed(3) + 's' + (data.personalBest ? ' · PERSONAL BEST' : ''), data.personalBest ? 'best' : 'neutral', 2.6);
      }
      if (type === 'lap') {
        this.sectors = [null, null, null];
        const text = 'LAP ' + data.lap + ' · ' + M.time(data.time) + (data.valid ? data.personalBest ? ' · NEW PERSONAL BEST' : '' : ' · INVALID');
        this.toast(text, !data.valid ? 'warning' : data.personalBest ? 'best' : 'neutral', 4.5);
        this.updateMenuRecord();
      }
      if (type === 'pause') this.openDialog('pause-dialog');
      if (type === 'resume') this.closeDialog('pause-dialog');
      if (type === 'impact') {
        if (race.settings.cameraShake && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { document.body.classList.remove('impact'); void document.body.offsetWidth; document.body.classList.add('impact'); }
      }
      if (type === 'finish') { this.closeDialogs(); this.showResults(race); }
    }
    update(race, dt) {
      const now = performance.now();
      if (this.toastUntil && now > this.toastUntil) { this.visible('toast', false); this.toastUntil = 0; }
      if (this.goUntil && now > this.goUntil) { this.visible('start-lights', false); this.goUntil = 0; }
      if (!race.player || race.state === 'menu') return;
      const car = race.player, settings = race.settings, order = race.standings();
      this.text('hud-speed', Math.round(car.speed * (settings.units === 'mph' ? 2.236936 : 3.6)).toString().padStart(3, '0'));
      this.text('hud-gear', car.reversing ? 'R' : car.gear);
      this.text('hud-position', order.indexOf(car) + 1); this.text('hud-grid', ' / ' + race.cars.length);
      this.text('hud-lap', settings.mode === 'race' ? Math.min(settings.laps, car.completedLaps + 1) : car.completedLaps + 1);
      this.text('hud-laps', settings.mode === 'race' ? ' / ' + settings.laps : ' / ∞');
      const lapTime = car.startedLap ? race.elapsed - car.lapStart : 0;
      this.text('hud-time', lapTime > 0 ? M.time(lapTime) : '0:00.000');
      const record = this.storage.best(settings);
      this.text('hud-best', M.time(Math.min(car.bestLap, record ? record.time : Infinity)));
      this.text('hud-last', M.time(car.lastLap));
      const minutes = Math.floor(race.elapsed / 60).toString().padStart(2, '0'), seconds = Math.floor(race.elapsed % 60).toString().padStart(2, '0');
      this.text('hud-session-time', minutes + ':' + seconds);
      this.text('lap-valid', car.lapValid ? 'LAP VALID' : 'LAP INVALID · TRACK LIMITS');
      this.el('lap-valid').classList.toggle('invalid', !car.lapValid);
      for (let i = 0; i < 3; i++) {
        const element = this.el('sector-' + (i + 1)), data = this.sectors[i];
        element.className = data ? 'done' + (data.personalBest ? ' personal-best' : '') : '';
        element.title = data ? data.duration.toFixed(3) + 's' : 'Sector ' + (i + 1);
      }
      const tire = A.CONFIG.tires[car.tire], condition = Math.round((1 - car.wear) * 100);
      this.el('tire-dot').style.backgroundColor = tire.color; this.text('tire-label', tire.label);
      this.text('tire-condition', condition + '%'); this.el('tire-meter').style.width = condition + '%'; this.el('tire-meter').style.backgroundColor = tire.color;
      this.text('hud-temperature', Math.round(car.temperature) + '°C'); this.text('hud-fuel', car.fuel.toFixed(1) + ' kg');
      this.text('hud-damage', Math.round((1 - car.damage) * 100) + '%'); this.text('hud-gforce', car.gForce.toFixed(1) + ' G');
      this.el('throttle-meter').style.width = car.throttle * 100 + '%'; this.el('brake-meter').style.width = car.brake * 100 + '%';
      this.el('energy-row').classList.toggle('unavailable', !car.spec.supportsBoost);
      this.el('energy-label').firstChild.nodeValue = car.spec.supportsBoost ? (car.carType === 'formula' ? 'ERS ' : 'BOOST ') : 'NO BOOST ';
      document.querySelector('[data-drive=boost]').disabled = !car.spec.supportsBoost;
      document.querySelector('[data-drive=drs]').disabled = !car.spec.supportsDrs;
      this.el('energy-row').title = car.spec.supportsBoost ? 'Hybrid boost — hold Space while accelerating' : 'This car has no hybrid boost';
      this.el('ers-meter').style.width = car.spec.supportsBoost ? car.battery * 100 + '%' : '0%'; this.text('hud-ers', car.spec.supportsBoost ? Math.round(car.battery * 100) + '%' : 'N/A');
      this.dashboard.classList.toggle('boosting', car.boost);
      const rev = M.clamp((car.rpm - car.spec.redline * 0.5) / (car.spec.redline * 0.45), 0, 1);
      this.revLights.forEach((light, i) => light.classList.toggle('on', rev > i / this.revLights.length));
      const drs = this.el('drs-status'); drs.classList.toggle('available', car.drsAvailable); drs.classList.toggle('active', car.drs);
      drs.classList.toggle('unsupported', !car.spec.supportsDrs);
      drs.firstChild.nodeValue = car.spec.supportsDrs ? 'DRS ' : 'NO DRS ';
      drs.title = !car.spec.supportsDrs ? 'This car has no movable DRS wing' : car.drs ? 'Rear wing open' : car.drsAvailable ? 'DRS available — hold Shift' : settings.weather === 'wet' ? 'DRS disabled in wet conditions' : 'DRS unavailable — wait for the zone and eligibility';
      this.text('hud-flag', race.flag);
      const flag = this.el('flag-strip'); flag.className = 'flag-strip' + (race.flag === 'WRONG WAY' ? ' red' : race.flag === 'YELLOW FLAG' ? ' yellow' : race.flag === 'PIT LIMITER' ? ' blue' : '');
      this.updatePit(car, race);
      if (now - this.lastBoard > 180) { this.updateBoard(order, race); this.drawMinimap(race); this.lastBoard = now; }
    }
    updateBoard(order, race) {
      const leader = order[0];
      order.forEach((car, index) => {
        const view = this.boardRows.get(car.id); if (!view) return;
        view.position.textContent = index + 1;
        let gap = index === 0 ? 'LEADER' : '+' + (Math.max(0, leader.totalDistance - car.totalDistance) / Math.max(15, leader.speed)).toFixed(1);
        const lapsBehind = Math.floor(Math.max(0, leader.totalDistance - car.totalDistance) / race.track.length);
        if (lapsBehind > 0) gap = '+' + lapsBehind + ' LAP';
        if (car.finished) gap = index === 0 ? 'FINISH' : '+' + (car.finishTime - leader.finishTime).toFixed(1);
        if (car.pitActive) gap = 'PIT';
        if (race.settings.mode === 'timeattack') gap = 'SOLO';
        view.gap.textContent = gap;
        const container = this.el('leaderboard-rows');
        if (container.children[index] !== view.row) container.insertBefore(view.row, container.children[index] || null);
      });
    }
    updatePit(car, race) {
      this.visible('pit-panel', car.pitRequested || car.pitActive);
      const button = this.el('pit-button'); button.classList.toggle('active', car.pitRequested || car.pitActive);
      button.disabled = car.pitActive || race.state !== 'running';
      const text = car.pitActive ? 'PIT AUTO-DRIVE' : car.pitRequested ? 'CANCEL PIT' : 'PIT REQUEST';
      if (button.firstChild.nodeValue !== text + ' ') button.firstChild.nodeValue = text + ' ';
      this.el('pit-tire').disabled = car.pitActive;
      if (!car.pitRequested && !car.pitActive) return;
      this.text('pit-title', car.pitServicing ? 'BOX BOX · SERVICE IN PROGRESS' : car.pitActive ? car.pitDone ? 'PIT EXIT · AUTO-DRIVE' : 'PIT LANE · AUTO-DRIVE' : 'PIT STOP REQUESTED');
      this.text('pit-timer', car.pitServicing ? car.pitTimer.toFixed(1) + 's' : car.pitActive ? car.pitDone ? 'MERGING' : '80 KM/H' : 'ENTRY AHEAD');
      this.text('pit-detail', car.pitServicing ? 'Tires · repairs · fuel · battery' : car.pitActive ? 'Hands off · Control returns after pit exit' : 'Auto-drive at pit entry · Next set: ' + race.pitCompound.toUpperCase());
    }
    createMap(canvas, menu) {
      const width = canvas.width, height = canvas.height, padding = menu ? 24 : 29;
      const angle = menu ? Math.PI / 2 - 0.14 : -0.12, cos = Math.cos(angle), sin = Math.sin(angle);
      const rotated = this.track.samples.map(p => ({ x: p.x * cos + p.z * sin, y: p.x * sin - p.z * cos }));
      const bounds = rotated.reduce((b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minY: Math.min(b.minY, p.y), maxY: Math.max(b.maxY, p.y) }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
      const scale = Math.min((width - padding * 2) / (bounds.maxX - bounds.minX), (height - padding * 2) / (bounds.maxY - bounds.minY));
      const centerX = (bounds.minX + bounds.maxX) / 2, centerY = (bounds.minY + bounds.maxY) / 2;
      const point = p => ({ x: width / 2 + (p.x * cos + p.z * sin - centerX) * scale, y: height / 2 + (p.x * sin - p.z * cos - centerY) * scale });
      const background = document.createElement('canvas'); background.width = width; background.height = height;
      const ctx = background.getContext('2d');
      ctx.strokeStyle = 'rgba(87,123,144,.10)'; ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y < height; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
      const path = new Path2D();
      this.track.samples.forEach((sample, i) => { if (i % 4) return; const p = point(sample); if (i === 0) path.moveTo(p.x, p.y); else path.lineTo(p.x, p.y); }); path.closePath();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(137,186,206,.08)'; ctx.lineWidth = menu ? 14 : 12; ctx.stroke(path);
      ctx.strokeStyle = menu ? '#92a8b0' : '#526d80'; ctx.lineWidth = menu ? 4 : 4.5; ctx.stroke(path);
      ctx.strokeStyle = '#daff3e'; ctx.lineWidth = menu ? 4 : 4.5;
      for (const [from, to] of this.track.drsZones) {
        ctx.beginPath(); for (let s = from; s <= to; s += 4) { const p = point(this.track.sample(s)); if (s === from) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); } ctx.stroke();
      }
      ctx.strokeStyle = '#548cbb'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath();
      for (let s = this.track.pit.entry; s < this.track.length + this.track.pit.exit; s += 4) { const p = point(this.track.sample(s, this.track.pitOffset(M.mod(s, this.track.length)))); if (s === this.track.pit.entry) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); } ctx.stroke(); ctx.setLineDash([]);
      const start = point(this.track.sample(0)); ctx.fillStyle = '#f1f5f7'; ctx.fillRect(start.x - 3, start.y - 3, 6, 6);
      ctx.font = 'bold 9px Consolas,monospace'; ctx.fillStyle = '#adbbc5'; ctx.fillText('START', start.x + 10, start.y + 3);
      if (menu) {
        ctx.font = '9px Consolas,monospace'; ctx.fillStyle = '#94a7b1';
        for (const [s, label] of [[this.track.length / 3, 'S1'], [this.track.length * 2 / 3, 'S2']]) { const p = point(this.track.sample(s)); ctx.fillText(label, p.x + 8, p.y - 7); }
      }
      return { canvas, background, point, ctx: canvas.getContext('2d') };
    }
    drawMenuMap() { this.menuMap.ctx.drawImage(this.menuMap.background, 0, 0); }
    drawMinimap(race) {
      const { canvas, background, point, ctx } = this.map; ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(background, 0, 0);
      const ghost = race.ghostPose();
      if (ghost) { const p = point(ghost); ctx.fillStyle = '#80d9ff'; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, M.TAU); ctx.fill(); ctx.globalAlpha = 1; }
      const cars = race.cars.filter(car => !car.isPlayer).concat(race.player || []);
      cars.forEach(car => {
        const p = point(car); ctx.fillStyle = car.team.color; ctx.strokeStyle = '#0c1820'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, car.isPlayer ? 5.7 : 3.8, 0, M.TAU); ctx.fill(); ctx.stroke();
        if (car.isPlayer) { ctx.strokeStyle = '#daff3e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, M.TAU); ctx.stroke(); }
      });
    }
    showResults(race) {
      const car = race.player, order = race.standings(), position = order.indexOf(car) + 1, solo = race.settings.mode !== 'race';
      this.visible('start-lights', false); this.visible('pit-panel', false); this.visible('touch-controls', false);
      this.text('results-eyebrow', solo ? (race.settings.mode === 'practice' ? 'FREE PRACTICE · SESSION SUMMARY' : 'TIME ATTACK · SESSION SUMMARY') : 'CHEQUERED FLAG');
      this.el('results-title').replaceChildren(document.createTextNode(solo ? 'SESSION COMPLETE' : position === 1 ? 'VICTORY' : 'RACE COMPLETE'), Object.assign(document.createElement('span'), { textContent: '.' }));
      this.text('results-description', solo ? race.track.displayName + ' · ' + car.definition.name + ' · ' + car.completedLaps + ' completed lap' + (car.completedLaps === 1 ? '' : 's') + ' · ' + car.laps.filter(lap => lap.valid).length + ' valid · Best laps are saved locally.' : race.track.displayName + ' · ' + car.definition.name + ' · ' + race.settings.laps + ' lap' + (race.settings.laps === 1 ? '' : 's') + ' · ' + race.settings.difficulty.toUpperCase() + ' AI · ' + (race.settings.weather === 'wet' ? 'Wet conditions' : 'Dry conditions'));
      this.text('result-position', solo ? car.completedLaps + ' LAPS' : 'P' + position);
      this.text('result-best', M.time(car.bestLap)); this.text('result-speed', Math.round(car.topSpeed * (race.settings.units === 'mph' ? 0.621371 : 1)) + (race.settings.units === 'mph' ? ' mph' : ' km/h'));
      this.text('result-penalty', '+' + car.penalty.toFixed(0) + 's');
      const body = this.el('results-rows'); body.replaceChildren();
      order.forEach((driver, index) => {
        const row = document.createElement('tr'); if (driver.isPlayer) row.className = 'you';
        const pos = document.createElement('td'); pos.textContent = index + 1;
        const name = document.createElement('td'); name.className = 'driver-cell';
        const marker = document.createElement('i'); marker.style.backgroundColor = driver.team.color; name.append(marker, document.createTextNode(driver.team.name));
        const time = document.createElement('td');
        time.textContent = solo ? M.time(race.elapsed) : driver.finished ? index === 0 ? M.time(driver.finishTime) : '+' + (driver.finishTime - order[0].finishTime).toFixed(3) + 's' : 'RUNNING · LAP ' + (driver.completedLaps + 1);
        const best = document.createElement('td'); best.textContent = M.time(driver.bestLap);
        row.append(pos, name, time, best); body.append(row);
      });
      this.openDialog('results-dialog');
    }
    fps(value) { this.text('fps-counter', Math.round(value) + ' FPS'); }
    ready() { this.visible('loading-screen', false); }
    error(message) {
      this.closeDialogs(); this.ready(); this.text('error-message', message); this.visible('error-screen', true);
    }
  }
  A.UI = UI;
})(globalThis.Apex = globalThis.Apex || {});
