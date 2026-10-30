'use strict';
const fs = require('node:fs');
const path = require('node:path');
const target = path.resolve(__dirname, '../js/main.js'); let s = fs.readFileSync(target, 'utf8');
function patch(before, after) { if (!s.includes(before)) { if (s.includes(after)) return; throw new Error('Expected main.js text missing: ' + before.slice(0, 80)); } s = s.replace(before, after); }
patch("this.storage = new A.Storage(); this.track = new A.Circuit();", "this.storage = new A.Storage(); this.settings = this.storage.settings();\n      this.track = new A.Circuit(this.settings.track, this.settings.direction);\n      this.optionsAutoResume = false; this.optionsReturnToPause = false;");
patch("this.ui.setSettings(this.settings);", "this.ui.setSettings(this.settings); this.ui.setTrack(this.track); this.ui.applyDisplay(this.settings);\n      this.graphics.applyOptions(this.settings);");
patch("this.input = new A.Input(action => this.action(action));", "this.input = new A.Input(action => this.action(action)); this.input.configure(this.settings);");
patch("this.graphics.bindRace(this.race); this.input.clear(); this.input.enabled = true;", "this.track = this.race.track; this.graphics.bindRace(this.race); this.input.configure(this.race.settings); this.input.clear(); this.input.enabled = true;");
patch("this.audio.stop(); this.graphics.showMenu(); this.ui.showGarage();", "this.audio.stop(); this.graphics.showMenu(); this.settings = this.ui.getSettings();\n        this.selectTrack(this.settings); this.graphics.applyOptions(this.settings); this.ui.applyDisplay(this.settings); this.ui.showGarage();");
patch("this.audio.unlock(); this.settings = { ...settings }; this.storage.saveSettings(this.settings);", "this.audio.unlock(); this.settings = A.normalizeSettings(settings); this.storage.saveSettings(this.settings); this.input.configure(this.settings);\n      this.optionsAutoResume = false; this.optionsReturnToPause = false;");
patch("    action(action, value) {", `    selectTrack(settings) {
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
    action(action, value) {`);
patch("const race = this.race, helpOpen = this.ui?.el('help-dialog').open;", "const race = this.race, helpOpen = this.ui?.el('help-dialog').open, optionsOpen = this.ui?.el('options-dialog').open;");
patch("this.settings = { ...value }; this.storage.saveSettings(this.settings);\n        if (race.state === 'menu') this.graphics.setQuality(value.quality);", "this.updateSettings(value);");
patch("      if (action === 'fullscreen')", `      if (action === 'options') { this.showOptions(); return; }
      if (action === 'closeOptions') { this.closeOptions(); return; }
      if (action === 'resetOptions') {
        const current = this.ui.getSettings(), defaults = { ...A.CONFIG.defaults, track: current.track, direction: current.direction };
        if (race.state !== 'menu') for (const key of Object.keys(defaults)) if (!['steeringResponse', 'gamepadDeadzone', 'camera', 'fov', 'cameraShake', 'racingLine', 'ghost', 'minimap', 'hud', 'units', 'showFps'].includes(key)) defaults[key] = current[key];
        this.ui.setSettings(defaults); this.updateSettings(defaults); return;
      }
      if (action === 'nextTrack' || action === 'previousTrack') {
        if (race.state !== 'menu') return;
        const ids = Object.keys(A.TRACKS), current = this.ui.getSettings(), index = ids.indexOf(current.track);
        current.track = ids[(index + (action === 'nextTrack' ? 1 : ids.length - 1)) % ids.length];
        this.ui.setSettings(current); this.updateSettings(current); return;
      }
      if (action === 'fullscreen')`);
patch("if (helpOpen) { this.closeHelp(); return; }", "if (optionsOpen) { this.closeOptions(); return; }\n        if (helpOpen) { this.closeHelp(); return; }");
patch("if (helpOpen || !['running', 'countdown'].includes(race.state))", "if (helpOpen || optionsOpen || !['running', 'countdown'].includes(race.state))");
patch("if (action === 'camera') { this.ui.text('camera-label', this.graphics.cycleCamera()); return; }", "if (action === 'camera') {\n        this.ui.text('camera-label', this.graphics.cycleCamera());\n        race.settings.camera = ['chase', 'cockpit', 'aerial'][this.graphics.cameraMode]; this.ui.el('setup-camera').value = race.settings.camera;\n        this.settings.camera = race.settings.camera; this.storage.saveSettings(this.settings); return;\n      }");
patch("'Math', 'Storage', 'Circuit'", "'Math', 'TRACKS', 'Storage', 'Circuit'");
fs.writeFileSync(target, s); console.log('Updated multi-track and option integration:', target);
