(function (A) {
  'use strict';
  const M = A.Math;
  const POINTS = [
    [-240, -50], [-240, 140], [-232, 270], [-170, 330], [-70, 325],
    [35, 290], [100, 190], [150, 130], [220, 155], [285, 215],
    [365, 185], [390, 75], [330, -25], [210, -75], [95, -100],
    [75, -170], [155, -245], [170, -335], [90, -405], [-25, -395],
    [-75, -300], [-130, -320], [-205, -375], [-255, -330], [-240, -220]
  ];
  function catmull(a, b, c, d, t) {
    return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  }
  class Circuit {
    constructor() {
      this.name = A.CONFIG.track.name;
      this.halfWidth = A.CONFIG.track.width / 2;
      this.wall = A.CONFIG.track.wall;
      this.points = POINTS.map(([x, z]) => ({ x, z }));
      this.samples = [];
      const n = POINTS.length;
      for (let i = 0; i < n; i++) {
        const p0 = POINTS[M.mod(i - 1, n)], p1 = POINTS[i], p2 = POINTS[(i + 1) % n], p3 = POINTS[(i + 2) % n];
        for (let j = 0; j < A.CONFIG.track.samplesPerSegment; j++) {
          const t = j / A.CONFIG.track.samplesPerSegment;
          this.samples.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), z: catmull(p0[1], p1[1], p2[1], p3[1], t), s: 0, index: this.samples.length });
        }
      }
      this.count = this.samples.length;
      let distance = 0;
      this.samples.forEach((p, i) => {
        p.s = distance;
        const next = this.samples[(i + 1) % this.count];
        p.segmentLength = Math.hypot(next.x - p.x, next.z - p.z);
        distance += p.segmentLength;
        const before = this.samples[M.mod(i - 1, this.count)];
        const dx = next.x - before.x, dz = next.z - before.z, length = Math.hypot(dx, dz);
        p.tx = dx / length; p.tz = dz / length;
        p.nx = p.tz; p.nz = -p.tx;
        p.yaw = Math.atan2(p.tx, p.tz);
      });
      this.length = distance;
      this.samples.forEach((p, i) => {
        const a = this.samples[M.mod(i - 4, this.count)], b = this.samples[(i + 4) % this.count];
        const ds = M.mod(b.s - a.s, this.length);
        p.curvature = M.angle(b.yaw - a.yaw) / Math.max(ds, 0.1);
      });
      this.drsZones = [[30, 185], [this.length * 0.50, this.length * 0.555]];
      this.sectors = [this.length / 3, this.length * 2 / 3];
      this.bounds = this.samples.reduce((b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minZ: Math.min(b.minZ, p.z), maxZ: Math.max(b.maxZ, p.z) }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
    }
    sample(distance, offset = 0) {
      const s = M.mod(distance, this.length);
      let lo = 0, hi = this.count - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (this.samples[mid].s <= s) lo = mid; else hi = mid - 1;
      }
      const a = this.samples[lo], b = this.samples[(lo + 1) % this.count];
      const t = M.clamp((s - a.s) / a.segmentLength, 0, 1);
      const yaw = a.yaw + M.angle(b.yaw - a.yaw) * t;
      const tx = Math.sin(yaw), tz = Math.cos(yaw);
      return { x: M.lerp(a.x, b.x, t) + tz * offset, z: M.lerp(a.z, b.z, t) - tx * offset, tx, tz, nx: tz, nz: -tx, yaw, s, curvature: M.lerp(a.curvature, b.curvature, t), index: lo };
    }
    project(x, z, hint) {
      let best = Infinity, bestIndex = 0, bestT = 0;
      const inspect = i => {
        i = M.mod(i, this.count);
        const a = this.samples[i], b = this.samples[(i + 1) % this.count];
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = M.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const px = a.x + dx * t, pz = a.z + dz * t;
        const d = (x - px) ** 2 + (z - pz) ** 2;
        if (d < best) { best = d; bestIndex = i; bestT = t; }
      };
      if (Number.isInteger(hint)) for (let i = hint - 45; i <= hint + 45; i++) inspect(i);
      if (!Number.isInteger(hint) || best > 45 * 45) {
        best = Infinity;
        for (let i = 0; i < this.count; i += 10) inspect(i);
        const coarse = bestIndex;
        for (let i = coarse - 12; i <= coarse + 12; i++) inspect(i);
      }
      const a = this.samples[bestIndex];
      const p = this.sample(a.s + a.segmentLength * bestT);
      p.offset = (x - p.x) * p.nx + (z - p.z) * p.nz;
      p.distance = Math.sqrt(best);
      return p;
    }
    delta(a, b) {
      let d = a - b;
      if (d > this.length / 2) d -= this.length;
      if (d < -this.length / 2) d += this.length;
      return d;
    }
    pitOffset(s) {
      s = M.mod(s, this.length);
      if (s >= this.length - 235) return 14.3 * M.smoothstep((s - (this.length - 235)) / 100);
      if (s <= 125) return 14.3;
      if (s < 225) return 14.3 * (1 - M.smoothstep((s - 125) / 100));
      return 0;
    }
    isPitSection(s) { return s >= this.length - 235 || s <= 225; }
    surface(s, offset) {
      const a = Math.abs(offset);
      if (this.isPitSection(s) && offset > this.halfWidth && Math.abs(offset - this.pitOffset(s)) < 3.2) return 'pit';
      if (a <= this.halfWidth) return 'road';
      if (a <= this.halfWidth + 1.25) return 'curb';
      return 'gravel';
    }
    wallOffset(s, side) { return side > 0 && this.isPitSection(s) ? 23.2 : this.wall; }
    inDrsZone(s) { return this.drsZones.some(([a, b]) => s >= a && s <= b); }
  }
  A.Circuit = Circuit;
})(globalThis.Apex = globalThis.Apex || {});
