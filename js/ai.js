(function (A) {
  'use strict';
  const M = A.Math;
  class DriverAI {
    constructor(track, difficulty) {
      this.track = track;
      this.difficulty = A.CONFIG.difficulties[difficulty] || A.CONFIG.difficulties.club;
    }
    cornerSpeed(car, s) {
      const C = car.spec, k = Math.abs(this.track.sample(s).curvature);
      const mu = car.grip() * 0.64;
      const denominator = Math.max(0.0015, k - mu * C.downforce * car.aero.downforce / C.mass);
      return Math.min(C.maxSpeed * 0.90, Math.sqrt(mu * 9.81 / denominator));
    }
    controls(car, cars, dt, time) {
      const C = car.spec, track = this.track, p = track.sample(car.s), speed = Math.max(0, car.forwardSpeed);
      const state = car.ai, pit = car.pitActive;
      let desired = C.maxSpeed * 0.90;
      const pace = (car.isPlayer && pit ? 0.93 : this.difficulty.pace * state.pace) * (car.weather === 'wet' ? 0.86 : 1) * track.pace;
      for (let d = 0; d < 175; d += 9) {
        const limit = this.cornerSpeed(car, car.s + d) * pace;
        desired = Math.min(desired, Math.sqrt(limit * limit + 2 * (car.weather === 'wet' ? C.aiBrake * 0.625 : C.aiBrake) * d));
      }
      const preview = track.sample(car.s + 55);
      const nearCurve = p.curvature, farCurve = preview.curvature;
      let lane = Math.abs(farCurve) > Math.abs(nearCurve) * 1.45 && Math.abs(farCurve) > 0.007 ? -Math.sign(farCurve) * 2 : Math.sign(nearCurve) * Math.min(2, Math.abs(nearCurve) * 60);
      lane += Math.sin(time * 0.14 + state.noise) * 0.2;
      state.passTimer = Math.max(0, state.passTimer - dt);
      let blocking = null;
      for (const other of (car.trafficEnabled === false ? [] : cars)) {
        if (other === car || other.pitActive) continue;
        const ds = track.delta(other.s, car.s), lateral = Math.abs(other.offset - car.offset);
        if (ds > 0 && ds < 32 && lateral < 2.9 && (!blocking || ds < blocking.ds)) blocking = { other, ds };
        if (Math.abs(ds) < 7 && lateral < 2.5 && other.id < car.id) {
          lane = M.clamp(other.offset + (car.offset >= other.offset ? 3 : -3), -5.8, 5.8);
          state.passLane = lane; state.passTimer = 1.2;
        }
      }
      if (blocking && !pit) {
        if (state.passTimer <= 0 && blocking.ds < 27 && Math.abs(farCurve) < 0.008 && Math.abs(nearCurve) < 0.008) {
          const left = blocking.other.offset - 3.4, right = blocking.other.offset + 3.4;
          const occupied = offset => cars.some(o => o !== car && o !== blocking.other && Math.abs(track.delta(o.s, car.s)) < 20 && Math.abs(o.offset - offset) < 2.6);
          const choices = [left, right].filter(o => Math.abs(o) < 5.7 && !occupied(o));
          if (choices.length) { state.passLane = choices.sort((a, b) => Math.abs(a - car.offset) - Math.abs(b - car.offset))[0]; state.passTimer = 2.5; }
        }
        if (state.passTimer > 0) lane = state.passLane;
        if (Math.abs(blocking.other.offset - car.offset) < 2.5) {
          // Start yielding before the apex instead of slamming the brakes at an 11 m gap.
          const safeSpeed = Math.max(0, blocking.other.forwardSpeed + (blocking.ds - 10) * 0.65);
          desired = Math.min(desired, Math.sqrt(safeSpeed * safeSpeed + 2 * 6 * Math.max(0, blocking.ds - 18)));
        }
      } else if (state.passTimer > 0) lane = state.passLane;
      const lookAhead = M.clamp(10 + speed * 0.42, 10, 46);
      if (pit) {
        lane = track.pitOffset(car.s + lookAhead);
        desired = Math.min(desired, 21.2);
        if (!car.pitDone) {
          const distance = M.mod(track.pit.box - car.s, track.length);
          if (distance < 130) desired = Math.min(desired, Math.sqrt(Math.max(0, 2 * 9 * (distance - 1))));
          if (distance < 2.5 || distance > track.length - 3) desired = 0;
        }
      }
      lane = pit ? lane : M.clamp(lane, -Math.min(5.8, track.halfWidth - 2), Math.min(5.8, track.halfWidth - 2));
      state.lane = M.damp(state.lane, lane, pit ? 2.6 : 1.6, dt);
      const target = track.sample(car.s + lookAhead, state.lane);
      const dx = target.x - car.x, dz = target.z - car.z;
      const forward = dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw);
      const lateral = dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw);
      const curvature = 2 * lateral / Math.max(16, dx * dx + dz * dz);
      const headingError = M.angle(p.yaw - car.yaw);
      let wheelAngle = Math.atan(C.wheelbase * curvature) + curvature * speed * speed * 0.0007;
      wheelAngle += M.clamp(headingError * 0.1, -0.12, 0.12);
      if (Math.abs(car.offset - (pit ? track.pitOffset(car.s) : state.lane)) > 5.5) desired = Math.min(desired, 20);
      if (Math.abs(headingError) > 0.5 || forward < 0) desired = Math.min(desired, 14);
      const steer = M.clamp(wheelAngle / car.maxSteer(), -1, 1);
      const error = desired - speed;
      const brake = M.clamp(-error * 0.21, 0, 1), throttle = brake > 0.05 ? 0 : M.clamp(error * 0.24 + 0.14, 0, 1);
      state.stuck = speed < 1.5 && desired > 7 ? state.stuck + dt : 0;
      if (state.stuck > 6 && !car.isPlayer) { car.reset(track); state.stuck = 0; }
      return { steer, throttle, brake, boost: C.supportsBoost && !pit && desired > 60 && speed > 45 && car.battery > 0.35, drs: C.supportsDrs && car.drsAvailable, limiter: pit };
    }
  }
  A.DriverAI = DriverAI;
})(globalThis.Apex = globalThis.Apex || {});
