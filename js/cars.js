(function (A) {
  'use strict';
  // Original, fictional classes. Gear values are road-speed shift bands in meters/second.
  const common = {
    ...A.CONFIG.car, frontDrive: 0, tireGrip: 1, steeringLock: 0.52, steeringFalloff: 27,
    shiftTime: 0.11, idleRpm: 4300, baseRpm: 3900, rpmRange: 8800, throttleRpm: 450,
    redline: 13100, reverseRpm: 6000, engineBraking: 350, fuelScale: 1,
    boostDrain: 0.038, energyRegen: 1, supportsBoost: true, supportsDrs: true,
    aiBrake: 12, collisionRadius: 1.04, collisionSegment: 1.38, audioPitch: 3,
    audioFilter: 1, audioLevel: 1
  };
  function definition(id, metadata, overrides) {
    const spec = { ...common, ...overrides };
    spec.gears = Object.freeze(spec.gears.slice());
    return Object.freeze({ id, ...metadata, spec: Object.freeze(spec) });
  }
  A.CARS = Object.freeze({
    formula: definition('formula', {
      name: 'Apex Formula', short: 'F1', category: 'MODERN OPEN WHEEL', model: 'formula',
      drive: 'RWD', engine: 'V6 TURBO HYBRID', difficulty: 'EXPERT', accent: '#daff3e',
      description: 'The original flagship. Massive downforce, eight gears, ERS deployment, and an active DRS rear wing.',
      features: ['ERS BOOST', 'DRS', '8-SPEED'], ratings: { speed: 97, grip: 98, braking: 97 },
      camera: { height: 1.31, forward: 0.04, chaseHeight: 3.9, chaseDistance: 9.1 }
    }, {}),
    gt: definition('gt', {
      name: 'Falcon GT', short: 'GT', category: 'GT RACING COUPE', model: 'gt',
      drive: 'RWD', engine: 'V8 NATURALLY ASPIRATED', difficulty: 'INTERMEDIATE', accent: '#ffae61',
      description: 'A wide-body racing coupe with a fixed rear wing. Heavier, more progressive handling and a strong V8.',
      features: ['FIXED WING', 'V8', '6-SPEED'], ratings: { speed: 78, grip: 75, braking: 79 },
      camera: { height: 1.14, forward: 0.2, chaseHeight: 4.15, chaseDistance: 8.7 }
    }, {
      mass: 1260, inertia: 2350, wheelbase: 2.7, frontLength: 1.45, rearLength: 1.25,
      halfWidth: 1.02, halfLength: 2.4, wheelRadius: 0.35,
      enginePower: 390000, boostPower: 0, maxDrive: 14000, drag: 0.77, downforce: 0.86,
      frontStiffness: 125000, rearStiffness: 163000, maxBrake: 43000, maxSpeed: 87,
      gears: [23, 36, 49, 61, 73, 87], tireGrip: 0.92, shiftTime: 0.16,
      idleRpm: 1400, baseRpm: 1350, rpmRange: 6800, throttleRpm: 260, redline: 8400, reverseRpm: 3400,
      engineBraking: 480, fuelScale: 1.07, supportsBoost: false, supportsDrs: false,
      aiBrake: 9, collisionRadius: 1.0, collisionSegment: 1.35, audioPitch: 2.15, audioFilter: 0.66, audioLevel: 1.13
    }),
    prototype: definition('prototype', {
      name: 'Vector Prototype', short: 'LMP', category: 'ENDURANCE PROTOTYPE', model: 'prototype',
      drive: 'RWD', engine: 'V6 HYBRID', difficulty: 'ADVANCED', accent: '#73d7ff',
      description: 'Low, enclosed, and built for endurance. Broad fenders, strong downforce, seven gears, and hybrid boost.',
      features: ['HYBRID BOOST', 'FIXED WING', '7-SPEED'], ratings: { speed: 91, grip: 90, braking: 91 },
      camera: { height: 1.08, forward: 0.18, chaseHeight: 3.8, chaseDistance: 9.6 }
    }, {
      mass: 970, inertia: 1920, wheelbase: 3.0, frontLength: 1.65, rearLength: 1.35,
      halfWidth: 1.12, halfLength: 2.6, wheelRadius: 0.37,
      enginePower: 465000, boostPower: 85000, maxDrive: 15600, drag: 0.73, downforce: 1.85,
      frontStiffness: 113000, rearStiffness: 150000, maxBrake: 45500, maxSpeed: 97,
      gears: [24, 36, 49, 61, 72, 84, 97], tireGrip: 0.98, shiftTime: 0.13,
      idleRpm: 2400, baseRpm: 2200, rpmRange: 7200, throttleRpm: 360, redline: 9800, reverseRpm: 4100,
      fuelScale: 1.12, supportsDrs: false, aiBrake: 11,
      collisionRadius: 1.1, collisionSegment: 1.45, audioPitch: 2.8, audioFilter: 0.86
    }),
    touring: definition('touring', {
      name: 'Pulse Touring', short: 'TCR', category: 'TOURING HATCHBACK', model: 'touring',
      drive: 'FWD', engine: 'INLINE-4 TURBO', difficulty: 'ROOKIE FRIENDLY', accent: '#c29cff',
      description: 'A compact touring racer with front-wheel drive. Lower power, approachable braking, and predictable understeer.',
      features: ['FRONT-WHEEL DRIVE', 'TURBO', '6-SPEED'], ratings: { speed: 58, grip: 61, braking: 66 },
      camera: { height: 1.29, forward: 0.22, chaseHeight: 4.2, chaseDistance: 8.1 }
    }, {
      mass: 1120, inertia: 1800, wheelbase: 2.65, frontLength: 1.1, rearLength: 1.55,
      halfWidth: 0.96, halfLength: 2.15, wheelRadius: 0.33,
      enginePower: 235000, boostPower: 0, maxDrive: 12000, drag: 0.81, downforce: 0.34,
      frontStiffness: 133000, rearStiffness: 116000, maxBrake: 34000, maxSpeed: 74,
      gears: [20, 31, 42, 53, 63, 74], frontDrive: 1, tireGrip: 0.87, shiftTime: 0.18,
      idleRpm: 1250, baseRpm: 1200, rpmRange: 6100, throttleRpm: 250, redline: 7700, reverseRpm: 3100,
      engineBraking: 310, fuelScale: 0.73, supportsBoost: false, supportsDrs: false,
      aiBrake: 7.5, collisionRadius: 0.94, collisionSegment: 1.18, audioPitch: 1.95, audioFilter: 0.72
    }),
    classic: definition('classic', {
      name: 'Heritage GP', short: 'GP', category: 'VINTAGE OPEN WHEEL', model: 'classic',
      drive: 'RWD', engine: 'V8 NATURALLY ASPIRATED', difficulty: 'ADVANCED', accent: '#f0d794',
      description: 'A lightweight cigar-bodied racer with exposed wheels and a raw V8. Modest aero, five gears, no hybrid aids.',
      features: ['LIGHTWEIGHT', 'OPEN COCKPIT', '5-SPEED'], ratings: { speed: 70, grip: 60, braking: 72 },
      camera: { height: 1.16, forward: 0.07, chaseHeight: 3.65, chaseDistance: 8.1 }
    }, {
      mass: 650, inertia: 1040, wheelbase: 2.5, frontLength: 1.4, rearLength: 1.1,
      halfWidth: 0.89, halfLength: 2.2, wheelRadius: 0.34,
      enginePower: 275000, boostPower: 0, maxDrive: 11800, drag: 0.68, downforce: 0.43,
      frontStiffness: 70000, rearStiffness: 97000, maxBrake: 23500, maxSpeed: 82,
      gears: [23, 37, 51, 66, 82], tireGrip: 0.88, shiftTime: 0.23,
      idleRpm: 2000, baseRpm: 1900, rpmRange: 6500, throttleRpm: 280, redline: 8800, reverseRpm: 3500,
      engineBraking: 300, fuelScale: 0.85, supportsBoost: false, supportsDrs: false,
      aiBrake: 8.5, collisionRadius: 0.87, collisionSegment: 1.23, audioPitch: 2.2, audioFilter: 0.8, audioLevel: 1.12
    })
  });
  A.getCar = id => A.CARS[id] || A.CARS.formula;
})(globalThis.Apex = globalThis.Apex || {});
