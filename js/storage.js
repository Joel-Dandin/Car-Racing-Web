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
    write() {
      try { localStorage.setItem(this.key, JSON.stringify(this.data)); }
      catch { this.available = false; }
    }
    settings() { return { ...A.CONFIG.defaults, ...this.data.settings }; }
    saveSettings(settings) { this.data.settings = { ...settings }; this.write(); }
    recordKey(settings) { return 'azure-' + settings.weather + '-' + (settings.assists ? 'assisted' : 'unassisted'); }
    best(settings) {
      const record = this.data.records[this.recordKey(settings)];
      return record && Number.isFinite(record.time) && record.time > 0 ? record : null;
    }
    saveBest(settings, time, frames) {
      const previous = this.best(settings);
      if (previous && previous.time <= time) return false;
      this.data.records[this.recordKey(settings)] = { time, frames: frames.slice(0, 4000), date: new Date().toISOString() };
      this.write(); return true;
    }
  }
  A.Storage = Storage;
})(globalThis.Apex = globalThis.Apex || {});
