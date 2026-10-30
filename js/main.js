(function (A) {
  'use strict';
  const idleInput = () => ({ steer: 0, throttle: 0, brake: 0, boost: false, drs: false, rearView: false });
  class Game {
    constructor() {
      this.running = true; this.accumulator = 0; this.lastFrame = 0;
      this.frameCount = 0; this.fpsTime = 0; this.lastInput = idleInput();
      this.helpAutoResume = false; this.helpReturnToPause = false;
      this.storage = new A.Storage(); this.settings = this.storage.settings();
      this.track = new A.Circuit(this.settings.track, this.settings.direction);
      this.optionsAutoResume = false; this.optionsReturnToPause = false;
      const touch = navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches;
      document.body.classList.toggle('touch-device', touch);
      this.settings = this.storage.settings();
      if (touch && !this.storage.data.settings.quality) this.settings.quality = 'medium';
      this.audio = new A.Audio(this.settings.volume);
      this.graphics = new A.Renderer(document.getElementById('game-canvas'), this.track, this.settings.quality);
      this.race = new A.Race(this.track, this.storage, (type, data) => this.onRaceEvent(type, data));
      this.ui = new A.UI(this.track, this.storage, (action, value) => this.action(action, value));
      this.ui.setSettings(this.settings); this.ui.setTrack(this.track); this.ui.applyDisplay(this.settings);
      this.graphics.applyOptions(this.settings);
      this.input = new A.Input(action => this.action(action)); this.input.configure(this.settings);
      this.ui.setSound(this.audio.muted, this.audio.supported);
      this.canvas = document.getElementById('game-canvas');
      this.canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault(); this.race.pause(); this.fail('The graphics context was lost. Close other GPU-heavy tabs, then reload the game.');
      });
      window.addEventListener('pagehide', () => { this.audio.stop(); this.input.clear(); });
      this.graphics.update(0, this.race, this.lastInput);
      this.ui.ready(); this.ui.showGarage();
      this.boundFrame = timestamp => this.frame(timestamp);
      this.animationId = requestAnimationFrame(this.boundFrame);
    }
    onRaceEvent(type, data) {
      if (type === 'start') {
        this.track = this.race.track; this.graphics.bindRace(this.race); this.input.configure(this.race.settings); this.input.clear(); this.input.enabled = true;
        this.lastInput = idleInput(); this.accumulator = 0;
        this.ui.startRace(this.race); this.audio.lastGear = 1;
      }
      if (type === 'pause') { this.input.clear(); this.input.enabled = false; this.accumulator = 0; this.audio.stop(); }
      if (type === 'resume') { this.input.clear(); this.input.enabled = true; this.accumulator = 0; this.lastFrame = performance.now(); }
      if (type === 'menu') {
        this.input.clear(); this.input.enabled = false; this.accumulator = 0; this.lastInput = idleInput();
        this.audio.stop(); this.graphics.showMenu(); this.settings = this.ui.getSettings();
        this.selectTrack(this.settings); this.graphics.applyOptions(this.settings); this.ui.applyDisplay(this.settings); this.ui.showGarage();
      }
      if (type === 'finish') { this.input.clear(); this.input.enabled = false; this.audio.stop(); }
      this.ui.event(type, data, this.race); this.audio.event(type, data);
    }
    start(settings) {
      this.audio.unlock(); this.settings = A.normalizeSettings(settings); this.storage.saveSettings(this.settings); this.input.configure(this.settings);
      this.optionsAutoResume = false; this.optionsReturnToPause = false;
      this.helpAutoResume = false; this.helpReturnToPause = false; this.race.start(this.settings);
    }
    selectTrack(settings) {
      if (this.track.id !== settings.track || this.track.direction !== settings.direction) this.track = new A.Circuit(settings.track, settings.direction);
      this.race.track = this.track; this.graphics.setTrack(this.track); this.ui.setTrack(this.track);
    }
    updateSettings(settings) {
      this.settings = A.normalizeSettings(settings); this.storage.saveSettings(this.settings); this.input.configure(this.settings);
      if (this.race.state === 'menu') {
        this.selectTrack(this.settings); this.graphics.applyOptions(this.settings); this.ui.applyDisplay(this.settings);
      } else {
        const keys = ['steeringResponse', 'gamepadDeadzone', 'camera', 'fov', 'cameraShake', 'racingLine', 'ghost', 'minimap', 'hud', 'units', 'showFps', 'quality', 'volume'];
        const oldCamera = this.race.settings.camera;
        for (const key of keys) this.race.settings[key] = this.settings[key];
        this.ui.applyDisplay(this.race.settings); this.graphics.applyOptions(this.race.settings);
        if (oldCamera !== this.race.settings.camera) {
          this.graphics.cameraMode = ['chase', 'cockpit', 'aerial'].indexOf(this.race.settings.camera); this.graphics.cameraReady = false;
          this.ui.text('camera-label', this.graphics.cameraNames[this.graphics.cameraMode]);
        }
        this.race.ghost = this.race.settings.mode === 'timeattack' && this.race.settings.ghost ? this.storage.best(this.race.settings) : null;
      }
    }
    showOptions() {
      if (this.ui.el('options-dialog').open) return;
      this.optionsAutoResume = ['running', 'countdown'].includes(this.race.state);
      this.optionsReturnToPause = this.race.state === 'paused';
      if (this.optionsAutoResume) this.race.pause();
      this.ui.closeDialog('pause-dialog'); this.ui.showOptions(this.race.state !== 'menu'); this.input.clear();
    }
    closeOptions() {
      this.ui.closeDialog('options-dialog');
      if (this.optionsAutoResume && this.race.state === 'paused') { this.audio.unlock(); this.race.resume(); }
      else if (this.optionsReturnToPause && this.race.state === 'paused') this.ui.openDialog('pause-dialog');
      this.optionsAutoResume = false; this.optionsReturnToPause = false;
    }
    action(action, value) {
      if (!this.running && !['fullscreen', 'mute'].includes(action)) return;
      const race = this.race, helpOpen = this.ui?.el('help-dialog').open, optionsOpen = this.ui?.el('options-dialog').open;
      if (action === 'start') { this.start(this.ui.getSettings()); return; }
      if (action === 'restart') { this.start({ ...race.settings, volume: this.audio.volume }); return; }
      if (action === 'settings') {
        this.updateSettings(value);
        return;
      }
      if (action === 'mute') {
        this.audio.unlock(); this.audio.toggleMute(); this.ui.setSound(this.audio.muted, this.audio.supported); return;
      }
      if (action === 'volume') {
        this.audio.unlock(); this.audio.setVolume(value); this.settings.volume = value;
        this.storage.saveSettings({ ...this.ui.getSettings(), volume: value }); return;
      }
      if (action === 'options') { this.showOptions(); return; }
      if (action === 'closeOptions') { this.closeOptions(); return; }
      if (action === 'resetOptions') {
        const current = this.ui.getSettings(), defaults = { ...A.CONFIG.defaults, track: current.track, direction: current.direction };
        if (race.state !== 'menu') for (const key of Object.keys(defaults)) if (!['steeringResponse', 'gamepadDeadzone', 'camera', 'fov', 'cameraShake', 'racingLine', 'ghost', 'minimap', 'hud', 'units', 'showFps'].includes(key)) defaults[key] = current[key];
        this.ui.setSettings(defaults); this.audio.setVolume(defaults.volume); this.updateSettings(defaults); return;
      }
      if (action === 'nextCar' || action === 'previousCar') {
        if (race.state !== 'menu') return;
        const ids = Object.keys(A.CARS), current = this.ui.getSettings(), index = ids.indexOf(current.carType);
        current.carType = ids[(index + (action === 'nextCar' ? 1 : ids.length - 1)) % ids.length];
        this.ui.setSettings(current); this.updateSettings(current); return;
      }
      if (action === 'nextTrack' || action === 'previousTrack') {
        if (race.state !== 'menu') return;
        const ids = Object.keys(A.TRACKS), current = this.ui.getSettings(), index = ids.indexOf(current.track);
        current.track = ids[(index + (action === 'nextTrack' ? 1 : ids.length - 1)) % ids.length];
        this.ui.setSettings(current); this.updateSettings(current); return;
      }
      if (action === 'fullscreen') { this.fullscreen(); return; }
      if (action === 'help') { this.showHelp(); return; }
      if (action === 'closeHelp') { this.closeHelp(); return; }
      if (action === 'blur') { race.pause(); return; }
      if (action === 'pause' || action === 'home') {
        if (optionsOpen) { this.closeOptions(); return; }
        if (helpOpen) { this.closeHelp(); return; }
        if (race.state === 'paused') { this.audio.unlock(); race.resume(); }
        else if (['running', 'countdown'].includes(race.state)) race.pause();
        return;
      }
      if (action === 'resume') { this.audio.unlock(); this.ui.closeDialog('help-dialog'); race.resume(); return; }
      if (action === 'menu') {
        this.helpAutoResume = false; this.helpReturnToPause = false; race.toMenu(); return;
      }
      if (action === 'endSession') { race.endSession(); return; }
      if (helpOpen || optionsOpen || !['running', 'countdown'].includes(race.state)) return;
      if (action === 'camera') {
        this.ui.text('camera-label', this.graphics.cycleCamera());
        race.settings.camera = ['chase', 'cockpit', 'aerial'][this.graphics.cameraMode]; this.ui.el('setup-camera').value = race.settings.camera;
        this.settings.camera = race.settings.camera; this.storage.saveSettings(this.settings); return;
      }
      if (action === 'reset') { race.recover(); return; }
      if (action === 'pit') { race.requestPit(this.ui.el('pit-tire').value); return; }
      if (action === 'pitCompound') { if (!race.player.pitActive) race.pitCompound = value; return; }
      if (action === 'limiter' && race.state === 'running' && !race.player.pitActive) {
        race.manualLimiter = !race.manualLimiter;
        this.ui.toast('PIT LIMITER ' + (race.manualLimiter ? 'ON · 80 KM/H' : 'OFF'), race.manualLimiter ? 'warning' : 'neutral', 2.5); return;
      }
      if (action === 'shiftUp' || action === 'shiftDown') {
        if (race.player.transmission === 'manual') race.player.shift(action === 'shiftUp' ? 1 : -1);
      }
    }
    showHelp() {
      if (this.ui.el('help-dialog').open) return;
      this.helpAutoResume = ['running', 'countdown'].includes(this.race.state);
      this.helpReturnToPause = this.race.state === 'paused';
      if (this.helpAutoResume) this.race.pause();
      this.ui.closeDialog('pause-dialog'); this.ui.openDialog('help-dialog'); this.input.clear();
    }
    closeHelp() {
      this.ui.closeDialog('help-dialog');
      if (this.helpAutoResume && this.race.state === 'paused') { this.audio.unlock(); this.race.resume(); }
      else if (this.helpReturnToPause && this.race.state === 'paused') this.ui.openDialog('pause-dialog');
      this.helpAutoResume = false; this.helpReturnToPause = false;
    }
    fullscreen() {
      try {
        const request = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
        if (request?.catch) request.catch(() => this.ui.toast('Fullscreen is unavailable in this browser or embedded view.', 'warning', 3));
      } catch { this.ui.toast('Fullscreen is unavailable in this browser.', 'warning', 3); }
    }
    frame(timestamp) {
      if (!this.running) return;
      try {
        const realDt = this.lastFrame ? Math.max(0, (timestamp - this.lastFrame) / 1000) : 1 / 60;
        const dt = Math.min(A.CONFIG.maxFrame, realDt); this.lastFrame = timestamp;
        this.fpsTime += realDt; this.frameCount++;
        if (this.fpsTime >= 0.6) { this.ui.fps(this.frameCount / this.fpsTime); this.fpsTime = 0; this.frameCount = 0; }
        const active = ['running', 'countdown'].includes(this.race.state);
        if (active) {
          this.accumulator += dt;
          let steps = 0;
          while (this.accumulator >= A.CONFIG.fixedStep && steps++ < 10) {
            this.lastInput = this.input.sample(A.CONFIG.fixedStep);
            this.race.step(A.CONFIG.fixedStep, this.lastInput); this.accumulator -= A.CONFIG.fixedStep;
            if (!['running', 'countdown'].includes(this.race.state)) { this.accumulator = 0; break; }
          }
        } else {
          this.accumulator = 0;
          // Poll controller menu buttons even when the physics clock is stopped.
          this.input.sample(dt); this.lastInput = idleInput();
        }
        const visualDt = this.race.state === 'paused' || this.race.state === 'finished' ? 0 : dt;
        this.graphics.update(visualDt, this.race, this.lastInput);
        this.ui.update(this.race, dt); this.audio.update(this.race);
        this.animationId = requestAnimationFrame(this.boundFrame);
      } catch (error) { this.fail(error.message || String(error)); console.error(error); }
    }
    fail(message) {
      this.running = false; if (this.animationId) cancelAnimationFrame(this.animationId);
      this.input?.clear(); this.audio?.stop();
      if (this.ui) this.ui.error(message);
      else {
        document.getElementById('loading-screen')?.classList.add('hidden');
        const text = document.getElementById('error-message'); if (text) text.textContent = message;
        document.getElementById('error-screen')?.classList.remove('hidden');
      }
    }
  }
  A.Game = Game;
  function boot() {
    try {
      if (!globalThis.THREE) throw new Error('Three.js is missing. Keep vendor/three.min.js with the game, or run npm install and npm run assets.');
      for (const name of ['Math', 'TRACKS', 'CARS', 'Storage', 'Circuit', 'Vehicle', 'DriverAI', 'Input', 'Assets', 'Renderer', 'Audio', 'Race', 'UI']) {
        if (!A[name]) throw new Error('Game module missing: ' + name + '. Keep the entire js folder beside index.html.');
      }
      A.game = new Game();
    } catch (error) {
      console.error(error);
      document.getElementById('loading-screen')?.classList.add('hidden');
      const message = document.getElementById('error-message'); if (message) message.textContent = error.message || String(error);
      document.getElementById('error-screen')?.classList.remove('hidden');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})(globalThis.Apex = globalThis.Apex || {});
