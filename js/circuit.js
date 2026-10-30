(function (A) {
  'use strict';
  const M = A.Math;
  // Legacy default remains available when individual physics modules are loaded in isolation.
  const FALLBACK = {
    id: 'azure', name: 'Azure Coast', short: 'AC', location: 'PORT AZURE', type: 'COASTAL CIRCUIT',
    theme: 'coast', seed: 94, width: 18, wall: 19, pace: 1, temperature: 26,
    description: 'The original coastal classic.', character: 'BALANCED / TECHNICAL', accent: '#70d9f2',
    drs: [[30, 185], [0.50, 0.555]],
    points: [[-240, -50], [-240, 140], [-232, 270], [-170, 330], [-70, 325], [35, 290], [100, 190], [150, 130], [220, 155], [285, 215], [365, 185], [390, 75], [330, -25], [210, -75], [95, -100], [75, -170], [155, -245], [170, -335], [90, -405], [-25, -395], [-75, -300], [-130, -320], [-205, -375], [-255, -330], [-240, -220]]
  };
  function catmull(a, b, c, d, t) {
    return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  }
  class Circuit {
    constructor(id = 'azure', direction = 'forward') {
      this.definition = (A.TRACKS && A.TRACKS[id]) || (A.TRACKS && A.TRACKS.azure) || FALLBACK;
      const d = this.definition;
      this.id = d.id; this.direction = direction === 'reverse' ? 'reverse' : 'forward';
      this.name = d.name; this.displayName = d.name + (this.direction === 'reverse' ? ' / Reverse' : '');
      this.halfWidth = d.width / 2; this.wall = d.wall; this.pace = d.pace || 1;
      const points = this.direction === 'reverse' ? [d.points[0], ...d.points.slice(1).reverse()] : d.points;
      this.points = points.map(([x, z]) => ({ x, z })); this.cornerCount = points.length;
      this.samples = [];
      const n = points.length;
      for (let i = 0; i < n; i++) {
        const p0 = points[M.mod(i - 1, n)], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
        for (let j = 0; j < A.CONFIG.track.samplesPerSegment; j++) {
          const t = j / A.CONFIG.track.samplesPerSegment;
          this.samples.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), z: catmull(p0[1], p1[1], p2[1], p3[1], t), s: 0, index: this.samples.length });
        }
      }
      this.count = this.samples.length;
      let distance = 0;
      this.samples.forEach((p, i) => {
        p.s = distance; const next = this.samples[(i + 1) % this.count];
        p.segmentLength = Math.hypot(next.x - p.x, next.z - p.z); distance += p.segmentLength;
        const before = this.samples[M.mod(i - 1, this.count)];
        const dx = next.x - before.x, dz = next.z - before.z, length = Math.hypot(dx, dz);
        p.tx = dx / length; p.tz = dz / length; p.nx = p.tz; p.nz = -p.tx; p.yaw = Math.atan2(p.tx, p.tz);
      });
      this.length = distance;
      this.samples.forEach((p, i) => {
        const a = this.samples[M.mod(i - 4, this.count)], b = this.samples[(i + 4) % this.count];
        p.curvature = M.angle(b.yaw - a.yaw) / Math.max(M.mod(b.s - a.s, this.length), 0.1);
      });
      const zones = d.drs.map(([a, b]) => [a < 1 ? a * this.length : a, b < 1 ? b * this.length : b]);
      this.drsZones = this.direction === 'reverse' ? zones.map(([a, b]) => [this.length - b, this.length - a]).sort((a, b) => a[0] - b[0]) : zones;
      this.sectors = [this.length / 3, this.length * 2 / 3];
      this.bounds = this.samples.reduce((b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minZ: Math.min(b.minZ, p.z), maxZ: Math.max(b.maxZ, p.z) }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
      // Pit lane is generated for the selected direction on its start/finish straight.
      this.pit = {
        entry: this.length - 235, entryEnd: this.length - 145, ramp: 100,
        box: 58, holdEnd: 125, exit: 225,
        offset: this.halfWidth + 5.3, width: 4.85, speed: 22.22,
        wall: Math.max(this.wall, this.halfWidth + 14.2)
      };
      let area = 0; this.points.forEach((p, i) => { const q = this.points[(i + 1) % n]; area += p.x * q.z - q.x * p.z; });
      this.orientation = area < 0 ? 'CLOCKWISE' : 'COUNTER-CLOCKWISE';
    }
    sample(distance, offset = 0) {
      const s = M.mod(distance, this.length);
      let lo = 0, hi = this.count - 1;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (this.samples[mid].s <= s) lo = mid; else hi = mid - 1; }
      const a = this.samples[lo], b = this.samples[(lo + 1) % this.count], t = M.clamp((s - a.s) / a.segmentLength, 0, 1);
      const yaw = a.yaw + M.angle(b.yaw - a.yaw) * t, tx = Math.sin(yaw), tz = Math.cos(yaw);
      return { x: M.lerp(a.x, b.x, t) + tz * offset, z: M.lerp(a.z, b.z, t) - tx * offset, tx, tz, nx: tz, nz: -tx, yaw, s, curvature: M.lerp(a.curvature, b.curvature, t), index: lo };
    }
    project(x, z, hint) {
      let best = Infinity, bestIndex = 0, bestT = 0;
      const inspect = i => {
        i = M.mod(i, this.count); const a = this.samples[i], b = this.samples[(i + 1) % this.count];
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = M.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const px = a.x + dx * t, pz = a.z + dz * t, distance = (x - px) ** 2 + (z - pz) ** 2;
        if (distance < best) { best = distance; bestIndex = i; bestT = t; }
      };
      if (Number.isInteger(hint)) for (let i = hint - 45; i <= hint + 45; i++) inspect(i);
      if (!Number.isInteger(hint) || best > 45 * 45) {
        best = Infinity; for (let i = 0; i < this.count; i += 10) inspect(i);
        const coarse = bestIndex; for (let i = coarse - 12; i <= coarse + 12; i++) inspect(i);
      }
      const a = this.samples[bestIndex], p = this.sample(a.s + a.segmentLength * bestT);
      p.offset = (x - p.x) * p.nx + (z - p.z) * p.nz; p.distance = Math.sqrt(best); return p;
    }
    delta(a, b) {
      let d = a - b; if (d > this.length / 2) d -= this.length; if (d < -this.length / 2) d += this.length; return d;
    }
    pitOffset(distance) {
      const s = M.mod(distance, this.length), pit = this.pit;
      if (s >= pit.entry) return pit.offset * M.smoothstep((s - pit.entry) / pit.ramp);
      if (s <= pit.holdEnd) return pit.offset;
      if (s < pit.exit) return pit.offset * (1 - M.smoothstep((s - pit.holdEnd) / (pit.exit - pit.holdEnd)));
      return 0;
    }
    isPitSection(distance) { const s = M.mod(distance, this.length); return s >= this.pit.entry || s <= this.pit.exit; }
    surface(s, offset) {
      const a = Math.abs(offset);
      if (this.isPitSection(s) && offset > this.halfWidth && Math.abs(offset - this.pitOffset(s)) < this.pit.width / 2 + 0.75) return 'pit';
      if (a <= this.halfWidth) return 'road';
      if (a <= this.halfWidth + 1.25) return 'curb';
      return 'gravel';
    }
    wallOffset(s, side) { return side > 0 && this.isPitSection(s) ? this.pit.wall : this.wall; }
    inDrsZone(distance) { const s = M.mod(distance, this.length); return this.drsZones.some(([a, b]) => s >= a && s <= b); }
  }
  A.Circuit = Circuit;
})(globalThis.Apex = globalThis.Apex || {});
