(function (A) {
  'use strict';
  class Storage {
    constructor() {
      this.key = 'apex-formula-v1'; this.available = true; this.data = { settings: {}, records: {} };
      try {
        const raw = localStorage.getItem(this.key);
        if (raw) {
          const data = JSON.parse(raw);
          if (data && typeof data === 'object') {
            this.data.settings = data.settings && typeof data.settings === 'object' ? data.settings : {};
            this.data.records = data.records && typeof data.records === 'object' ? data.records : {};
          }
        }
      } catch { this.available = false; }
    }
    write() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch { this.available = false; } }
    settings() { return A.normalizeSettings(this.data.settings); }
    saveSettings(settings) { this.data.settings = A.normalizeSettings(settings); this.write(); }
    recordKey(settings) {
      const s = A.normalizeSettings(settings);
      const base = s.track + '-' + s.weather + '-' + (s.assists ? 'assisted' : 'unassisted') + (s.carType === 'formula' ? '' : '-car-' + s.carType);
      // Default Azure records keep their old key. New layouts/setups cannot share ghosts.
      if (s.direction === 'forward' && s.aero === 'balanced' && s.brakeBias === 59 && s.fuelUse && s.collisions && s.penalties && s.wearRate === 'normal' && s.damage === 'full') return base;
      return base + '-' + s.direction + '-' + s.aero + '-b' + s.brakeBias + '-f' + Number(s.fuelUse) + '-c' + Number(s.collisions) + '-p' + Number(s.penalties) + '-w' + s.wearRate + '-d' + s.damage;
    }
    best(settings) {
      const record = this.data.records[this.recordKey(settings)];
      return record && Number.isFinite(record.time) && record.time > 0 ? record : null;
    }
    saveBest(settings, time, frames) {
      if (!Number.isFinite(time) || time <= 0 || !Array.isArray(frames)) return false;
      const previous = this.best(settings); if (previous && previous.time <= time) return false;
      this.data.records[this.recordKey(settings)] = { time, frames: frames.slice(0, 4000), date: new Date().toISOString(), carType: settings.carType || 'formula', track: settings.track || 'azure', direction: settings.direction || 'forward' };
      this.write(); return true;
    }
  }
  A.Storage = Storage;
})(globalThis.Apex = globalThis.Apex || {});
