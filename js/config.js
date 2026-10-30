(function (A) {
  'use strict';
  A.VERSION = '1.0.0';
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
    defaults: { mode: 'race', laps: 3, difficulty: 'club', weather: 'dry', tire: 'medium', assists: true, transmission: 'auto', quality: 'high', volume: 0.55 }
  });
})(globalThis.Apex = globalThis.Apex || {});
