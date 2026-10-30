(function (A) {
  'use strict';
  const M = A.Math;
  class Vehicle {
    constructor(team, index, track, settings) {
      this.team = team; this.id = index; this.isPlayer = index === 0;
      this.definition = A.getCar(settings.carType); this.carType = this.definition.id; this.spec = this.definition.spec;
      const C = this.spec;
      this.tire = settings.tire; this.weather = settings.weather; this.assists = settings.assists;
      this.transmission = this.isPlayer ? settings.transmission : 'auto';
      this.aero = A.CONFIG.aero[settings.aero] || A.CONFIG.aero.balanced;
      this.brakeBias = (Number(settings.brakeBias) || 59) / 100;
      this.damageScale = settings.damage === 'off' ? 0 : settings.damage === 'reduced' ? 0.35 : 1;
      this.wearScale = settings.wearRate === 'off' ? 0 : settings.wearRate === 'fast' ? 3 : 1;
      this.fuelEnabled = settings.fuelUse !== false;
      this.fuelPerLap = 3.2 * C.fuelScale * track.length / 2691.1;
      this.x = 0; this.z = 0; this.yaw = 0; this.vx = 0; this.vz = 0; this.yawRate = 0;
      this.speed = 0; this.forwardSpeed = 0; this.sideSpeed = 0; this.steer = 0;
      this.throttle = 0; this.brake = 0; this.gear = 1; this.rpm = C.idleRpm; this.shiftTimer = 0;
      this.battery = 1; this.boost = false; this.drs = false; this.drsAvailable = false;
      this.fuel = settings.mode === 'race' ? this.fuelPerLap * settings.laps + 3 : 22;
      this.wear = 0; this.temperature = settings.weather === 'wet' ? 58 : 76;
      this.damage = 0; this.slip = 0; this.frontSlip = 0; this.rearSlip = 0; this.gForce = 0;
      this.surface = 'road'; this.wheelSpin = 0; this.s = 0; this.offset = 0; this.trackIndex = 0;
      this.totalDistance = 0; this.distanceDriven = 0; this.topSpeed = 0; this.lastImpact = 0;
      this.reverseHold = 0; this.reversing = false; this.finished = false; this.finishTime = null;
      this.completedLaps = 0; this.startedLap = false; this.lapStart = 0; this.lastLap = 0;
      this.bestLap = Infinity; this.lapValid = true; this.checkpoints = 0; this.sector = 0;
      this.sectorStart = 0; this.sectorTimes = []; this.bestSectors = [Infinity, Infinity, Infinity];
      this.laps = []; this.penalty = 0; this.offTrackTime = 0;
      this.pitRequested = false; this.pitActive = false; this.pitServicing = false;
      this.pitTimer = 0; this.pitDone = false; this.pitStops = 0; this.pitLimiter = false;
      this.ai = { lane: 0, passLane: 0, passTimer: 0, stuck: 0, pace: 1, noise: index * 0.77 };
      this.placeOnTrack(track, -24, 0);
    }
    placeOnTrack(track, s, offset = 0, speed = 0) {
      const p = track.sample(s, offset);
      this.x = p.x; this.z = p.z; this.yaw = p.yaw;
      this.vx = p.tx * speed; this.vz = p.tz * speed; this.yawRate = 0;
      this.s = p.s; this.offset = offset; this.trackIndex = p.index;
      this.speed = Math.abs(speed); this.forwardSpeed = speed; this.sideSpeed = 0;
      this.steer = 0; this.totalDistance = s; this.wheelSpin = 0;
    }
    maxSteer() { return this.spec.steeringLock / (1 + Math.abs(this.forwardSpeed) / this.spec.steeringFalloff); }
    shift(direction) {
      const C = this.spec;
      if (this.shiftTimer > 0 || this.reversing) return;
      const gear = M.clamp(this.gear + direction, 1, C.gears.length);
      if (gear !== this.gear) { this.gear = gear; this.shiftTimer = C.shiftTime; }
    }
    grip() {
      const tire = A.CONFIG.tires[this.tire];
      const tempLoss = Math.min(0.17, Math.abs(this.temperature - tire.optimum) * 0.003);
      let mu = tire.grip * this.spec.tireGrip * (1 - tempLoss) * (1 - this.wear * 0.28);
      if (this.weather === 'wet') mu *= this.tire === 'wet' ? 0.94 : 0.61;
      else if (this.tire === 'wet') mu *= 0.88;
      if (this.surface === 'curb') mu *= this.weather === 'wet' ? 0.73 : 0.91;
      if (this.surface === 'gravel') mu *= 0.43;
      return mu;
    }
    step(dt, input, track, context = {}) {
      const C = this.spec, oldS = this.s;
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = fz, rz = -fx;
      const u = this.vx * fx + this.vz * fz, v = this.vx * rx + this.vz * rz;
      this.forwardSpeed = u; this.sideSpeed = v; this.speed = Math.hypot(u, v);
      this.surface = track.surface(this.s, this.offset);
      this.lastImpact = Math.max(0, this.lastImpact - dt * 2);
      this.shiftTimer = Math.max(0, this.shiftTimer - dt);
      this.throttle = M.clamp(input.throttle || 0, 0, 1);
      this.brake = M.clamp(input.brake || 0, 0, 1);
      this.steer = M.damp(this.steer, M.clamp(input.steer || 0, -1, 1) * this.maxSteer(), 13, dt);
      if (!this.isPlayer || this.pitActive || this.finished) this.reversing = false;
      else {
        if (this.brake > 0.7 && Math.abs(u) < 0.8 && this.throttle < 0.1) this.reverseHold += dt;
        else this.reverseHold = 0;
        if (this.reverseHold > 0.65) this.reversing = true;
        if (this.throttle > 0.1 && Math.abs(u) < 0.8) this.reversing = false;
      }
      if (this.transmission === 'auto' && !this.reversing) {
        if (Math.abs(u) > C.gears[this.gear - 1] * 0.94 && this.gear < C.gears.length) this.shift(1);
        if (this.gear > 1 && Math.abs(u) < C.gears[this.gear - 2] * 0.74) this.shift(-1);
      }
      this.rpm = M.damp(this.rpm, this.reversing ? C.reverseRpm : M.clamp(C.baseRpm + Math.abs(u) / C.gears[this.gear - 1] * C.rpmRange + this.throttle * C.throttleRpm, C.idleRpm, C.redline), 18, dt);
      const mass = C.mass + this.fuel;
      this.boost = Boolean(C.supportsBoost && input.boost && this.battery > 0.012 && this.throttle > 0.45 && u > 8 && !this.pitActive);
      this.drs = Boolean(C.supportsDrs && input.drs && this.drsAvailable && this.brake < 0.08 && Math.abs(this.steer) < 0.11 && u > 22 && this.surface === 'road' && !this.pitActive);
      this.battery = M.clamp(this.battery + dt * (this.boost ? -C.boostDrain : (0.005 + this.brake * Math.abs(u) * 0.00048) * C.energyRegen), 0, 1);
      const power = (C.enginePower + (this.boost ? C.boostPower : 0)) * (1 - this.damage * 0.22) * (this.fuel > 0 ? 1 : 0.15);
      let drive = this.throttle * Math.min(C.maxDrive, power / Math.max(Math.abs(u), 12));
      if (this.shiftTimer > 0) drive *= 0.15;
      if (this.transmission === 'manual' && Math.abs(u) > C.gears[this.gear - 1]) drive *= 0.1;
      if (this.reversing) { drive = -this.brake * 5200 * Math.max(0, 1 - Math.abs(u) / 12); this.brake = this.throttle; }
      const downforce = C.downforce * this.aero.downforce * u * u * (this.drs ? 0.68 : 1) * (1 - this.damage * 0.18);
      const normal = mass * 9.81 + downforce;
      const weightTransfer = M.clamp((this.brake * 0.11 - this.throttle * 0.035) * mass * 9.81, -normal * 0.09, normal * 0.13);
      const frontNormal = normal * C.rearLength / C.wheelbase + weightTransfer;
      const rearNormal = normal - frontNormal;
      const mu = this.grip();
      const frontLimit = mu * frontNormal, rearLimit = mu * rearNormal;
      const direction = Math.sign(u) || (this.reversing ? -1 : 1);
      const brakeForce = this.brake * C.maxBrake * Math.min(1, Math.abs(u) / 1.2);
      const absReserve = this.assists ? M.clamp(0.97 - Math.abs(this.steer) * 1.1 - Math.abs(v) / Math.max(20, Math.abs(u)) * 1.4, 0.42, 0.97) : 1;
      let longFront = drive * C.frontDrive - direction * Math.min(brakeForce * this.brakeBias, frontLimit * absReserve);
      let longRear = drive * (1 - C.frontDrive) - direction * Math.min(brakeForce * (1 - this.brakeBias), rearLimit * absReserve);
      const denominator = Math.max(Math.abs(u), 7);
      const alphaFront = this.steer * direction - Math.atan2(v + C.frontLength * this.yawRate, denominator);
      const alphaRear = -Math.atan2(v - C.rearLength * this.yawRate, denominator);
      const desiredFront = C.frontStiffness * alphaFront;
      const desiredRear = C.rearStiffness * alphaRear;
      // Each axle uses a friction circle. Braking and cornering share the same tire grip.
      if (this.assists && !this.reversing && drive > 0) {
        if (C.frontDrive > 0) {
          const usage = Math.min(frontLimit * 0.85, Math.abs(desiredFront));
          longFront = Math.min(longFront, Math.sqrt(Math.max(0, frontLimit * frontLimit - usage * usage)));
        }
        if (C.frontDrive < 1) {
          const usage = Math.min(rearLimit * 0.85, Math.abs(desiredRear));
          longRear = Math.min(longRear, Math.sqrt(Math.max(0, rearLimit * rearLimit - usage * usage)));
        }
      }
      longFront = M.clamp(longFront, -frontLimit, frontLimit);
      longRear = M.clamp(longRear, -rearLimit, rearLimit);
      const sideFrontLimit = Math.sqrt(Math.max(0, frontLimit * frontLimit - longFront * longFront));
      const sideRearLimit = Math.sqrt(Math.max(0, rearLimit * rearLimit - longRear * longRear));
      const sideFront = sideFrontLimit * Math.tanh(desiredFront / Math.max(1, sideFrontLimit));
      const sideRear = sideRearLimit * Math.tanh(desiredRear / Math.max(1, sideRearLimit));
      const drag = C.drag * this.aero.drag * (this.drs ? 0.77 : 1) * (context.slipstream ? 0.84 : 1) * u * Math.abs(u);
      const rolling = (this.surface === 'gravel' ? 1800 + Math.abs(u) * 95 : 155) * Math.tanh(u * 2);
      const engineBrake = (1 - this.throttle) * C.engineBraking * Math.tanh(u);
      const longForce = longRear + longFront * Math.cos(this.steer) - sideFront * Math.sin(this.steer) - drag - rolling - engineBrake;
      const sideForce = sideRear + sideFront * Math.cos(this.steer) + longFront * Math.sin(this.steer);
      this.vx += (fx * longForce + rx * sideForce) / mass * dt;
      this.vz += (fz * longForce + rz * sideForce) / mass * dt;
      const torque = C.frontLength * (sideFront * Math.cos(this.steer) + longFront * Math.sin(this.steer)) - C.rearLength * sideRear;
      this.yawRate += (torque / C.inertia - this.yawRate * 0.32) * dt;
      if (Math.abs(u) < 7) {
        // A low-speed bicycle blend prevents singular slip angles at a standing start.
        const mix = M.clamp(1 - Math.abs(u) / 7, 0, 1);
        this.yawRate = M.damp(this.yawRate, u / C.wheelbase * Math.tan(this.steer), 20 * mix, dt);
        const lateralDamping = M.clamp(12 * mix * dt, 0, 1);
        this.vx -= rx * v * lateralDamping; this.vz -= rz * v * lateralDamping;
      }
      this.yawRate = M.clamp(this.yawRate, -2.8, 2.8);
      this.yaw = M.angle(this.yaw + this.yawRate * dt);
      if (this.speed < 0.12 && this.throttle < 0.05 && !(this.reversing && input.brake > 0.1)) {
        this.vx = 0; this.vz = 0; this.yawRate = 0;
      }
      this.x += this.vx * dt; this.z += this.vz * dt;
      let p = track.project(this.x, this.z, this.trackIndex);
      const side = Math.sign(p.offset) || 1, wall = track.wallOffset(p.s, side) - C.halfWidth;
      if (Math.abs(p.offset) > wall) {
        const nx = p.nx * side, nz = p.nz * side;
        const impact = Math.max(0, this.vx * nx + this.vz * nz);
        this.x = p.x + p.nx * wall * side; this.z = p.z + p.nz * wall * side;
        if (impact > 0) {
          this.vx = (this.vx - nx * impact * 1.13) * 0.92;
          this.vz = (this.vz - nz * impact * 1.13) * 0.92;
          this.yawRate *= 0.6; this.registerImpact(impact);
        }
        p = track.project(this.x, this.z, p.index);
      }
      this.trackIndex = p.index; this.s = p.s; this.offset = p.offset;
      const ds = track.delta(this.s, oldS);
      if (Math.abs(ds) < Math.max(5, this.speed * dt * 3)) this.totalDistance += ds;
      this.distanceDriven += Math.hypot(this.vx, this.vz) * dt;
      this.speed = Math.hypot(this.vx, this.vz);
      this.forwardSpeed = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw);
      this.wheelSpin += this.forwardSpeed / C.wheelRadius * dt;
      this.topSpeed = Math.max(this.topSpeed, this.speed * 3.6);
      this.frontSlip = Math.abs(alphaFront); this.rearSlip = Math.abs(alphaRear);
      this.slip = Math.max(this.frontSlip, this.rearSlip);
      this.gForce = M.damp(this.gForce, Math.hypot(longForce, sideForce) / mass / 9.81, 6, dt);
      const tire = A.CONFIG.tires[this.tire];
      const heatTarget = (this.weather === 'wet' ? 57 : 72) + Math.min(34, this.speed * 0.17 + this.slip * this.speed * 1.25 + this.brake * 8);
      this.temperature = M.damp(this.temperature, heatTarget, 0.035, dt);
      this.wear = M.clamp(this.wear + dt * (0.00016 + this.speed * 0.000008 + Math.max(0, this.slip - 0.12) * 0.005) * tire.wear * this.wearScale * (this.tire === 'wet' && this.weather === 'dry' ? 2 : 1), 0, 1);
      if (this.fuelEnabled) this.fuel = Math.max(0, this.fuel - dt * (0.003 + this.throttle * 0.023) * C.fuelScale);
      this.pitLimiter = Boolean(input.limiter || this.surface === 'pit' || this.pitActive);
      if (this.pitLimiter && this.speed > 22.22) {
        const amount = Math.max(22.22 / this.speed, 1 - dt * 4);
        this.vx *= amount; this.vz *= amount;
      }
    }
    registerImpact(speed) {
      if (speed < 1.8) return;
      this.lastImpact = Math.min(1, speed / 22);
      this.damage = M.clamp(this.damage + Math.max(0, speed - 3) * 0.006 * this.damageScale, 0, 0.85);
    }
    reset(track) {
      const s = this.s, total = this.totalDistance;
      this.placeOnTrack(track, s, 0, 0); this.totalDistance = total;
      this.lapValid = false; this.damage = Math.max(0, this.damage - 0.1);
      this.reversing = false; this.reverseHold = 0;
    }
  }
  function collideCars(cars, track) {
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j], ac = a.spec, bc = b.spec;
      if (a.pitServicing || b.pitServicing || Math.hypot(a.x - b.x, a.z - b.z) > ac.collisionSegment + bc.collisionSegment + ac.collisionRadius + bc.collisionRadius + 0.05) continue;
      const ax = Math.sin(a.yaw), az = Math.cos(a.yaw), bx = Math.sin(b.yaw), bz = Math.cos(b.yaw);
      const a0x = a.x - ax * ac.collisionSegment, a0z = a.z - az * ac.collisionSegment;
      const b0x = b.x - bx * bc.collisionSegment, b0z = b.z - bz * bc.collisionSegment;
      const d1x = ax * ac.collisionSegment * 2, d1z = az * ac.collisionSegment * 2;
      const d2x = bx * bc.collisionSegment * 2, d2z = bz * bc.collisionSegment * 2;
      const rx = a0x - b0x, rz = a0z - b0z;
      const aa = d1x * d1x + d1z * d1z, ee = d2x * d2x + d2z * d2z;
      const bb = d1x * d2x + d1z * d2z, cc = d1x * rx + d1z * rz, ff = d2x * rx + d2z * rz;
      const denominator = aa * ee - bb * bb;
      let s = denominator > 0.0001 ? M.clamp((bb * ff - cc * ee) / denominator, 0, 1) : 0;
      let t = (bb * s + ff) / ee;
      if (t < 0) { t = 0; s = M.clamp(-cc / aa, 0, 1); }
      else if (t > 1) { t = 1; s = M.clamp((bb - cc) / aa, 0, 1); }
      const dx = b0x + d2x * t - a0x - d1x * s, dz = b0z + d2z * t - a0z - d1z * s;
      const distance = Math.hypot(dx, dz), overlap = ac.collisionRadius + bc.collisionRadius - distance;
      if (overlap <= 0) continue;
      const fallbackX = b.x - a.x, fallbackZ = b.z - a.z, fallback = Math.hypot(fallbackX, fallbackZ);
      const nx = distance > 0.001 ? dx / distance : fallback > 0.001 ? fallbackX / fallback : az;
      const nz = distance > 0.001 ? dz / distance : fallback > 0.001 ? fallbackZ / fallback : -ax;
      const invA = 1 / (ac.mass + a.fuel), invB = 1 / (bc.mass + b.fuel), invSum = invA + invB;
      const correction = overlap + 0.005;
      a.x -= nx * correction * invA / invSum; a.z -= nz * correction * invA / invSum;
      b.x += nx * correction * invB / invSum; b.z += nz * correction * invB / invSum;
      const relative = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (relative < 0) {
        const impulse = -relative * 1.1 / invSum;
        a.vx -= nx * impulse * invA; a.vz -= nz * impulse * invA;
        b.vx += nx * impulse * invB; b.vz += nz * impulse * invB;
        a.registerImpact(-relative * 0.62); b.registerImpact(-relative * 0.62);
        a.yawRate += (nx * az - nz * ax) * relative * 0.007 * 1550 / ac.inertia;
        b.yawRate -= (nx * bz - nz * bx) * relative * 0.007 * 1550 / bc.inertia;
      }
      for (const car of [a, b]) {
        const p = track.project(car.x, car.z, car.trackIndex); car.s = p.s; car.offset = p.offset; car.trackIndex = p.index;
      }
    }
  }
  A.Vehicle = Vehicle; A.collideCars = collideCars;
})(globalThis.Apex = globalThis.Apex || {});
