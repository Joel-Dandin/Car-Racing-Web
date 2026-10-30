(function (A) {
  'use strict';
  const idleInput = () => ({ steer: 0, throttle: 0, brake: 0, boost: false, drs: false, rearView: false });
  class Game {
    constructor() {
      this.running = true; this.accumulator = 0; this.lastFrame = 0;
      this.frameCount = 0; this.fpsTime = 0; this.lastInput = idleInput();
      this.helpAutoResume = false; this.helpReturnToPause = false;
      this.storage = new A.Storage(); this.track = new A.Circuit();
      const touch = navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches;
      document.body.classList.toggle('touch-device', touch);
      this.settings = this.storage.settings();
      if (touch && !this.storage.data.settings.quality) this.settings.quality = 'medium';
      this.audio = new A.Audio(this.settings.volume);
      this.graphics = new A.Renderer(document.getElementById('game-canvas'), this.track, this.settings.quality);
      this.race = new A.Race(this.track, this.storage, (type, data) => this.onRaceEvent(type, data));
      this.ui = new A.UI(this.track, this.storage, (action, value) => this.action(action, value));
      this.ui.setSettings(this.settings);
      this.input = new A.Input(action => this.action(action));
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
        this.graphics.bindRace(this.race); this.input.clear(); this.input.enabled = true;
        this.lastInput = idleInput(); this.accumulator = 0;
        this.ui.startRace(this.race); this.audio.lastGear = 1;
      }
      if (type === 'pause') { this.input.clear(); this.input.enabled = false; this.accumulator = 0; this.audio.stop(); }
      if (type === 'resume') { this.input.clear(); this.input.enabled = true; this.accumulator = 0; this.lastFrame = performance.now(); }
      if (type === 'menu') {
        this.input.clear(); this.input.enabled = false; this.accumulator = 0; this.lastInput = idleInput();
        this.audio.stop(); this.graphics.showMenu(); this.ui.showGarage();
      }
      if (type === 'finish') { this.input.clear(); this.input.enabled = false; this.audio.stop(); }
      this.ui.event(type, data, this.race); this.audio.event(type, data);
    }
    start(settings) {
      this.audio.unlock(); this.settings = { ...settings }; this.storage.saveSettings(this.settings);
      this.helpAutoResume = false; this.helpReturnToPause = false; this.race.start(this.settings);
    }
    action(action, value) {
      if (!this.running && !['fullscreen', 'mute'].includes(action)) return;
      const race = this.race, helpOpen = this.ui?.el('help-dialog').open;
      if (action === 'start') { this.start(this.ui.getSettings()); return; }
      if (action === 'restart') { this.start({ ...race.settings, volume: this.audio.volume }); return; }
      if (action === 'settings') {
        this.settings = { ...value }; this.storage.saveSettings(this.settings);
        if (race.state === 'menu') this.graphics.setQuality(value.quality);
        return;
      }
      if (action === 'mute') {
        this.audio.unlock(); this.audio.toggleMute(); this.ui.setSound(this.audio.muted, this.audio.supported); return;
      }
      if (action === 'volume') {
        this.audio.unlock(); this.audio.setVolume(value); this.settings.volume = value;
        this.storage.saveSettings({ ...this.ui.getSettings(), volume: value }); return;
      }
      if (action === 'fullscreen') { this.fullscreen(); return; }
      if (action === 'help') { this.showHelp(); return; }
      if (action === 'closeHelp') { this.closeHelp(); return; }
      if (action === 'blur') { race.pause(); return; }
      if (action === 'pause' || action === 'home') {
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
      if (helpOpen || !['running', 'countdown'].includes(race.state)) return;
      if (action === 'camera') { this.ui.text('camera-label', this.graphics.cycleCamera()); return; }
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
      for (const name of ['Math', 'Storage', 'Circuit', 'Vehicle', 'DriverAI', 'Input', 'Assets', 'Renderer', 'Audio', 'Race', 'UI']) {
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
