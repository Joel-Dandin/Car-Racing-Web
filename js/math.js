(function (A) {
  'use strict';
  const TAU = Math.PI * 2;
  A.Math = {
    TAU,
    clamp: (x, lo, hi) => Math.max(lo, Math.min(hi, x)),
    lerp: (a, b, t) => a + (b - a) * t,
    mod: (x, n) => ((x % n) + n) % n,
    angle: x => ((x + Math.PI) % TAU + TAU) % TAU - Math.PI,
    damp: (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)),
    smoothstep: t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); },
    hypot: Math.hypot,
    rng(seed) {
      return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    },
    time(seconds, precision = 3) {
      if (!Number.isFinite(seconds) || seconds <= 0) return '--:--.---';
      const minutes = Math.floor(seconds / 60);
      return minutes + ':' + (seconds % 60).toFixed(precision).padStart(precision + 3, '0');
    }
  };
})(globalThis.Apex = globalThis.Apex || {});
