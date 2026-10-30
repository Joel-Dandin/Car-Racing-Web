(function (A) {
  'use strict';
  // Original circuits. Coordinates are meters; the start point sits on a long pit straight.
  A.TRACKS = Object.freeze({
    azure: {
      id: 'azure', name: 'Azure Coast', short: 'AC', location: 'PORT AZURE', type: 'COASTAL CIRCUIT',
      theme: 'coast', seed: 94, width: 18, wall: 19, pace: 1, temperature: 26,
      description: 'The original coastal classic. Fast sweepers, flowing esses, and a technical final sector.',
      character: 'BALANCED / TECHNICAL', accent: '#70d9f2',
      drs: [[30, 185], [0.50, 0.555]],
      points: [
        [-240, -50], [-240, 140], [-232, 270], [-170, 330], [-70, 325],
        [35, 290], [100, 190], [150, 130], [220, 155], [285, 215],
        [365, 185], [390, 75], [330, -25], [210, -75], [95, -100],
        [75, -170], [155, -245], [170, -335], [90, -405], [-25, -395],
        [-75, -300], [-130, -320], [-205, -375], [-255, -330], [-240, -220]
      ]
    },
    dunes: {
      id: 'dunes', name: 'Dune International', short: 'DI', location: 'SAHARA OASIS', type: 'DESERT GRAND PRIX',
      theme: 'desert', seed: 158, width: 20, wall: 24, pace: 0.98, temperature: 34,
      description: 'Wide asphalt, long straights, three DRS zones, and big braking opportunities among the dunes.',
      character: 'HIGH SPEED / OVERTAKING', accent: '#f4bd72',
      drs: [[35, 220], [0.21, 0.285], [0.61, 0.655]],
      points: [
        [-360, 0], [-360, 260], [-355, 440], [-255, 535], [-45, 530],
        [210, 525], [355, 440], [375, 295], [275, 205], [130, 170],
        [90, 65], [185, -35], [345, -85], [380, -240], [290, -365],
        [130, -345], [40, -245], [-105, -250], [-250, -410], [-355, -370], [-360, -250]
      ]
    },
    alpine: {
      id: 'alpine', name: 'Alpine Ring', short: 'AR', location: 'VAL MONT', type: 'MOUNTAIN PARK CIRCUIT',
      theme: 'alpine', seed: 317, width: 18, wall: 21, pace: 0.95, temperature: 17,
      description: 'A forest-lined circuit with linked direction changes, sweeping bends, and snow-capped scenery.',
      character: 'FLOWING / HIGH DOWNFORCE', accent: '#93dda6',
      drs: [[35, 205], [0.49, 0.535]],
      points: [
        [-300, 0], [-300, 260], [-270, 400], [-170, 465], [-45, 420],
        [65, 335], [165, 390], [295, 400], [360, 285], [305, 180],
        [205, 115], [240, 20], [355, -90], [345, -215], [230, -275],
        [100, -195], [20, -260], [-15, -395], [-170, -440], [-285, -355], [-300, -250]
      ]
    },
    metro: {
      id: 'metro', name: 'Metro Harbour', short: 'MH', location: 'NOVA CITY', type: 'URBAN STREET CIRCUIT',
      theme: 'city', seed: 619, width: 16, wall: 18, pace: 0.91, temperature: 23,
      description: 'Precision matters between city barriers. Short straights and tight corners reward clean exits.',
      character: 'PRECISION / STOP & GO', accent: '#bbacff',
      drs: [[35, 190]],
      points: [
        [-260, 0], [-260, 245], [-250, 350], [-175, 425], [20, 425],
        [135, 390], [145, 270], [75, 165], [150, 95], [270, 95],
        [360, 25], [355, -135], [265, -225], [140, -175], [65, -275],
        [-60, -360], [-200, -350], [-260, -250]
      ]
    }
  });
})(globalThis.Apex = globalThis.Apex || {});
