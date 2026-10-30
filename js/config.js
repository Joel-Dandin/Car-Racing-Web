(function (A) {
  'use strict';
  A.VERSION = '1.2.0';
  A.CONFIG = Object.freeze({
    fixedStep: 1 / 120,
    maxFrame: 0.075,
    car: {
      mass: 798, inertia: 1550, wheelbase: 3.45, frontLength: 1.9, rearLength: 1.55,
      halfWidth: 1.05, halfLength: 2.5, wheelRadius: 0.39,
      enginePower: 570000, boostPower: 125000, maxDrive: 15500,
      drag: 0.76, downforce: 2.25, frontStiffness: 90000, rearStiffness: 125000,
      maxBrake: 42000, maxSpeed: 100, batteryCapacity: 4000000,
      gears: [23, 33, 44, 54, 64, 74, 83, 101]
    },
    track: { name: 'Azure Coast', country: 'PORT AZURE', width: 18, runoff: 8.5, wall: 19, samplesPerSegment: 80 },
    difficulties: { rookie: { pace: 0.76, aggression: 0.55 }, club: { pace: 0.86, aggression: 0.75 }, pro: { pace: 0.96, aggression: 0.95 } },
    tires: {
      soft: { label: 'SOFT', color: '#ff4c58', grip: 1.69, wear: 1.45, optimum: 88 },
      medium: { label: 'MEDIUM', color: '#ffd447', grip: 1.60, wear: 1.0, optimum: 86 },
      hard: { label: 'HARD', color: '#f1f5f9', grip: 1.52, wear: 0.72, optimum: 83 },
      wet: { label: 'WET', color: '#58abff', grip: 1.22, wear: 0.9, optimum: 68 }
    },
    aero: {
      balanced: { label: 'BALANCED', downforce: 1, drag: 1 },
      speed: { label: 'LOW DRAG', downforce: 0.78, drag: 0.82 },
      grip: { label: 'HIGH DOWNFORCE', downforce: 1.24, drag: 1.13 }
    },
    liveries: {
      lime: { name: 'Apex Lime', color: '#daff3e', accent: '#111821' },
      scarlet: { name: 'Scarlet', color: '#f34659', accent: '#17202c' },
      aqua: { name: 'Aqua', color: '#3cd8da', accent: '#102b32' },
      orange: { name: 'Papaya', color: '#ff973d', accent: '#182334' },
      violet: { name: 'Violet', color: '#a287ff', accent: '#202538' },
      silver: { name: 'Silver', color: '#dae5ed', accent: '#24323d' }
    },
    teams: [
      { name: 'YOU', number: 7, color: '#daff3e', accent: '#111821', short: 'YOU' },
      { name: 'R. VEGA', number: 11, color: '#ee3948', accent: '#17202c', short: 'VEG' },
      { name: 'M. SATO', number: 22, color: '#36cbd3', accent: '#17202c', short: 'SAT' },
      { name: 'L. ROSSI', number: 16, color: '#fd9134', accent: '#192334', short: 'ROS' },
      { name: 'A. MOREAU', number: 31, color: '#6e81ff', accent: '#e5ecff', short: 'MOR' },
      { name: 'J. SILVA', number: 44, color: '#ef62bd', accent: '#242530', short: 'SIL' },
      { name: 'N. KOVAC', number: 55, color: '#cbd5e1', accent: '#cf2f44', short: 'KOV' },
      { name: 'E. REED', number: 63, color: '#27c990', accent: '#162e30', short: 'REE' }
    ],
    defaults: {
      carType: 'formula', track: 'azure', direction: 'forward', mode: 'race', laps: 3, opponents: 7,
      gridPosition: 'middle', startType: 'standing', difficulty: 'club', weather: 'dry', timeOfDay: 'day',
      tire: 'medium', assists: true, transmission: 'auto', aero: 'balanced', brakeBias: 59, livery: 'lime',
      damage: 'full', wearRate: 'normal', fuelUse: true, penalties: true, collisions: true,
      steeringResponse: 1, gamepadDeadzone: 0.12, camera: 'chase', fov: 0, cameraShake: true,
      racingLine: false, ghost: true, minimap: true, hud: 'full', units: 'kmh', showFps: true,
      quality: 'high', volume: 0.55
    }
  });
  // Validate saved or programmatic settings; never trust arbitrary local-storage values.
  A.normalizeSettings = function (values = {}) {
    const defaults = A.CONFIG.defaults, out = { ...defaults };
    const choices = {
      carType: Object.keys(A.CARS || { formula: true }),
      track: Object.keys(A.TRACKS || { azure: true }), direction: ['forward', 'reverse'],
      mode: ['race', 'timeattack', 'practice'], laps: [1, 3, 5, 10, 20], opponents: [0, 1, 3, 5, 7],
      gridPosition: ['front', 'middle', 'back', 'random'], startType: ['standing', 'rolling'],
      difficulty: ['rookie', 'club', 'pro'], weather: ['dry', 'wet'], timeOfDay: ['day', 'sunset', 'night'],
      tire: Object.keys(A.CONFIG.tires), transmission: ['auto', 'manual'], aero: Object.keys(A.CONFIG.aero),
      livery: Object.keys(A.CONFIG.liveries), damage: ['full', 'reduced', 'off'], wearRate: ['normal', 'fast', 'off'],
      camera: ['chase', 'cockpit', 'aerial'], hud: ['full', 'minimal'], units: ['kmh', 'mph'],
      quality: ['high', 'medium', 'low']
    };
    for (const [key, allowed] of Object.entries(choices)) {
      const value = typeof defaults[key] === 'number' ? Number(values[key]) : values[key];
      if (allowed.includes(value)) out[key] = value;
    }
    for (const [key, [min, max]] of Object.entries({ brakeBias: [54, 65], steeringResponse: [0.6, 1.5], gamepadDeadzone: [0.05, 0.25], fov: [-8, 12], volume: [0, 1] })) {
      const value = values[key];
      if (value !== undefined && value !== null && Number.isFinite(Number(value))) out[key] = Math.max(min, Math.min(max, Number(value)));
    }
    for (const key of ['assists', 'fuelUse', 'penalties', 'collisions', 'cameraShake', 'racingLine', 'ghost', 'minimap', 'showFps']) {
      if (typeof values[key] === 'boolean') out[key] = values[key];
    }
    return out;
  };
})(globalThis.Apex = globalThis.Apex || {});
