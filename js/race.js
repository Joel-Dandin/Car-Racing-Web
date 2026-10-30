(function (A) {
  'use strict';
  const M = A.Math;
  class Race {
    constructor(track, storage, emit = () => {}) {
      this.track = track; this.storage = storage; this.emit = emit;
      this.state = 'menu'; this.cars = []; this.elapsed = 0; this.countdown = 0;
      this.settings = { ...A.CONFIG.defaults }; this.ghost = null; this.replay = []; this.replayClock = 0;
      this.flag = 'GREEN FLAG'; this.manualLimiter = false; this.wrongWayTime = 0;
    }
    start(settings) {
      this.settings = A.normalizeSettings(settings);
      if (this.track.id !== this.settings.track || this.track.direction !== this.settings.direction) this.track = new A.Circuit(this.settings.track, this.settings.direction);
      this.elapsed = 0; this.countdown = 0; this.state = 'countdown';
      this.manualLimiter = false; this.wrongWayTime = 0; this.lastImpactTime = -5;
      this.flag = 'GREEN FLAG'; this.replay = []; this.replayClock = 0;
      this.ghost = this.settings.mode === 'timeattack' && this.settings.ghost ? this.storage.best(this.settings) : null;
      this.ai = new A.DriverAI(this.track, this.settings.difficulty);
      const count = this.settings.mode === 'timeattack' ? 1 : this.settings.opponents + 1;
      const paint = A.CONFIG.liveries[this.settings.livery];
      const teams = A.CONFIG.teams.slice(0, count).map((team, i) => i === 0 ? { ...team, color: paint.color, accent: paint.accent } : team);
      this.cars = teams.map((team, index) => new A.Vehicle(team, index, this.track, this.settings));
      const slots = this.cars.slice(1).map(c => c.id);
      let position = this.settings.gridPosition === 'front' ? 0 : this.settings.gridPosition === 'back' ? count - 1 : Math.floor(count / 2);
      if (this.settings.gridPosition === 'random') position = Math.floor(Math.random() * count);
      slots.splice(position, 0, 0);
      this.cars.forEach(car => {
        const slot = slots.indexOf(car.id);
        const s = count === 1 ? -28 : -12 - Math.floor(slot / 2) * 10 - (slot % 2) * 4.5;
        const offset = count === 1 ? 0 : (slot % 2 === 0 ? -2.85 : 2.85);
        car.placeOnTrack(this.track, s, offset, this.settings.startType === 'rolling' ? 16.67 : 0);
        car.ai.pace = 0.98 + (car.id % 4) * 0.012; car.ai.lane = offset;
        car.trafficEnabled = this.settings.collisions;
      });
      this.player = this.cars[0]; this.pitCompound = this.settings.tire;
      this.emit('start', this); return this.player;
    }
    pause() {
      if (!['running', 'countdown'].includes(this.state)) return false;
      this.resumeState = this.state; this.state = 'paused'; this.emit('pause'); return true;
    }
    resume() { if (this.state === 'paused') { this.state = this.resumeState || 'running'; this.emit('resume'); } }
    toMenu() { this.state = 'menu'; this.emit('menu'); }
    requestPit(compound) {
      const car = this.player; if (!car || car.pitActive || this.state !== 'running') return false;
      this.pitCompound = A.CONFIG.tires[compound] ? compound : car.tire;
      car.pitRequested = !car.pitRequested;
      this.emit('message', { text: car.pitRequested ? 'PIT CONFIRMED · Auto-drive takes over at pit entry.' : 'Pit request cancelled.', tone: car.pitRequested ? 'accent' : 'neutral' });
      return car.pitRequested;
    }
    recover() {
      const car = this.player; if (!car || this.state !== 'running' || car.pitServicing) return;
      car.pitActive = false; car.pitRequested = false; car.pitDone = false; car.reset(this.track);
      const penalized = this.settings.mode === 'race' && this.settings.penalties; if (penalized) car.penalty += 3;
      this.emit('message', { text: 'CAR RECOVERED · Lap invalid' + (penalized ? ' · +3s penalty' : ''), tone: 'warning' });
    }
    step(dt, playerInput = {}) {
      if (this.state === 'countdown') {
        const old = Math.floor(this.countdown); this.countdown += dt;
        if (Math.floor(this.countdown) !== old && this.countdown <= 5.1) this.emit('light', Math.floor(this.countdown));
        if (this.countdown >= 6.1) { this.state = 'running'; this.emit('go'); }
        return;
      }
      if (this.state !== 'running') return;
      this.elapsed += dt;
      const previous = this.cars.map(c => c.totalDistance), pit = this.track.pit;
      for (const car of this.cars) {
        if (car.pitRequested && !car.pitActive && car.s > pit.entry && car.s < pit.entryEnd) {
          car.pitActive = true; car.pitDone = false;
          if (car.isPlayer) this.emit('message', { text: 'PIT AUTO-DRIVE · 80 km/h limiter enabled.', tone: 'accent' });
        }
        if (car.pitServicing) { this.servicePit(car, dt); continue; }
        const ahead = this.cars.filter(o => o !== car && !o.pitActive).map(o => ({ car: o, distance: this.track.delta(o.s, car.s) })).filter(o => o.distance > 2).sort((a, b) => a.distance - b.distance)[0];
        const closeAhead = ahead && ahead.distance < Math.max(25, car.speed);
        car.drsAvailable = car.spec.supportsDrs && this.settings.weather === 'dry' && this.track.inDrsZone(car.s) && (this.settings.mode !== 'race' || (car.completedLaps >= 1 && closeAhead));
        const slipstream = ahead && ahead.distance < 45 && Math.abs(car.offset - ahead.car.offset) < 2.5 && Math.abs(M.angle(car.yaw - ahead.car.yaw)) < 0.2;
        const input = car.isPlayer && !car.pitActive && !car.finished ? { ...playerInput, limiter: this.manualLimiter } : this.ai.controls(car, this.cars, dt, this.elapsed);
        if (car.finished) { input.throttle *= 0.45; input.boost = false; }
        car.step(dt, input, this.track, { slipstream }); this.updatePit(car);
        const lapsLeft = this.settings.mode !== 'race' || car.completedLaps < this.settings.laps - 1;
        if (!car.isPlayer && !car.finished && !car.pitRequested && lapsLeft && (car.wear > 0.65 || car.damage > 0.42 || car.fuel < 1.8)) car.pitRequested = true;
      }
      if (this.settings.collisions) A.collideCars(this.cars, this.track);
      this.cars.forEach((car, i) => this.updateTiming(car, previous[i], dt));
      this.recordReplay(dt); this.updateFlags(dt);
      if (this.player.finished && this.state === 'running') this.finish();
    }
    updateTiming(car, previous, dt) {
      const length = this.track.length;
      if (car.surface === 'gravel' && car.speed > 4) {
        car.offTrackTime += dt; if (car.offTrackTime > 0.25) car.lapValid = false;
        if (this.settings.penalties && car.offTrackTime > 3 && car.offTrackTime < 3 + dt * 1.5 && car.speed > 15 && this.settings.mode === 'race') {
          car.penalty += 5;
          if (car.isPlayer) this.emit('message', { text: 'TRACK LIMITS · +5s penalty. Return to the circuit.', tone: 'warning' });
        }
      } else car.offTrackTime = 0;
      if (!car.startedLap && car.totalDistance >= 0) {
        car.startedLap = true; car.lapStart = this.elapsed; car.sectorStart = this.elapsed; car.checkpoints = 0; car.sector = 0;
        if (car.isPlayer) { this.replay = [[0, car.x, car.z, car.yaw]]; this.replayClock = 0; }
      }
      if (!car.startedLap || car.finished) return;
      const base = car.completedLaps * length, progress = car.totalDistance - base;
      for (let i = 0; i < 3; i++) if (progress >= length * (i + 1) / 4) car.checkpoints |= 1 << i;
      if (car.sector < 2 && progress >= length * (car.sector + 1) / 3) {
        const index = car.sector, duration = this.elapsed - car.sectorStart; car.sectorTimes[index] = duration;
        const personalBest = duration < car.bestSectors[index]; car.bestSectors[index] = Math.min(car.bestSectors[index], duration);
        car.sectorStart = this.elapsed; car.sector++; if (car.isPlayer) this.emit('sector', { index, duration, personalBest });
      }
      if (progress >= length && previous < base + length && car.checkpoints === 7) {
        const fraction = M.clamp((base + length - previous) / Math.max(0.001, car.totalDistance - previous), 0, 1);
        const crossingTime = this.elapsed - dt * (1 - fraction), duration = crossingTime - car.lapStart;
        car.sectorTimes[2] = crossingTime - car.sectorStart; car.bestSectors[2] = Math.min(car.bestSectors[2], car.sectorTimes[2]);
        car.lastLap = duration; if (car.lapValid) car.bestLap = Math.min(car.bestLap, duration);
        car.laps.push({ time: duration, valid: car.lapValid }); car.completedLaps++;
        if (car.isPlayer) {
          this.replay.push([duration, car.x, car.z, car.yaw]);
          const best = car.lapValid && this.storage.saveBest(this.settings, duration, this.replay);
          if (best && this.settings.mode === 'timeattack' && this.settings.ghost) this.ghost = this.storage.best(this.settings);
          this.emit('lap', { lap: car.completedLaps, time: duration, valid: car.lapValid, personalBest: best });
          this.replay = [[0, car.x, car.z, car.yaw]]; this.replayClock = 0;
        }
        car.lapStart = crossingTime; car.lapValid = true; car.checkpoints = 0; car.sector = 0; car.sectorTimes = []; car.sectorStart = crossingTime;
        if (this.settings.mode === 'race' && car.completedLaps >= this.settings.laps) {
          car.finished = true; car.finishTime = crossingTime + car.penalty; if (!car.isPlayer) this.emit('opponentFinish', car);
        }
      }
    }
    updatePit(car) {
      if (!car.pitActive) return; const pit = this.track.pit;
      if (!car.pitDone && Math.abs(this.track.delta(car.s, pit.box)) < 6.5 && car.speed < 1.8 && Math.abs(car.offset - pit.offset) < 4) {
        const total = car.totalDistance, previousS = car.s; car.placeOnTrack(this.track, pit.box, pit.offset);
        car.totalDistance = total + this.track.delta(pit.box, previousS);
        car.pitServicing = true; car.pitTimer = 3.2 + car.damage * 3; car.pitInitialTime = car.pitTimer;
        if (car.isPlayer) this.emit('pitService', car.pitTimer);
      }
      if (car.pitDone && car.s > pit.exit + 5 && car.s < pit.exit + 275) {
        car.pitActive = false; car.pitRequested = false; car.pitDone = false;
        if (car.isPlayer) { this.manualLimiter = false; this.emit('pitExit'); this.emit('message', { text: 'PIT EXIT · You have control. Watch for traffic.', tone: 'accent' }); }
      }
    }
    servicePit(car, dt) {
      car.pitTimer = Math.max(0, car.pitTimer - dt); car.vx = 0; car.vz = 0; car.speed = 0; car.throttle = 0; car.brake = 1;
      if (car.pitTimer > 0) return;
      car.tire = car.isPlayer ? this.pitCompound : (this.settings.weather === 'wet' ? 'wet' : 'medium');
      car.wear = 0; car.damage = 0; car.battery = 1; car.temperature = this.settings.weather === 'wet' ? 59 : 72;
      car.fuel = this.settings.mode === 'race' ? (this.settings.laps - car.completedLaps) * car.fuelPerLap + 2 : 22;
      car.pitServicing = false; car.pitDone = true; car.pitStops++;
      if (car.isPlayer) this.emit('message', { text: 'SERVICE COMPLETE · Fresh ' + car.tire.toUpperCase() + ' tires. Go, go, go!', tone: 'accent' });
    }
    recordReplay(dt) {
      const car = this.player; if (!car.startedLap) return;
      this.replayClock += dt;
      if (this.replayClock >= 0.1) { this.replayClock = 0; if (this.replay.length < 4000) this.replay.push([this.elapsed - car.lapStart, +car.x.toFixed(3), +car.z.toFixed(3), +car.yaw.toFixed(4)]); }
    }
    ghostPose() {
      if (this.settings.mode !== 'timeattack' || !this.settings.ghost || !this.ghost || !this.player?.startedLap) return null;
      const frames = this.ghost.frames; if (!Array.isArray(frames) || frames.length < 2) return null;
      const t = this.elapsed - this.player.lapStart; if (t > this.ghost.time || t < 0) return null;
      let lo = 0, hi = frames.length - 2;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (frames[mid][0] <= t) lo = mid; else hi = mid - 1; }
      const a = frames[lo], b = frames[lo + 1], f = M.clamp((t - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
      if (a.length < 4 || b.length < 4) return null;
      return { x: M.lerp(a[1], b[1], f), z: M.lerp(a[2], b[2], f), yaw: a[3] + M.angle(b[3] - a[3]) * f };
    }
    updateFlags(dt) {
      const car = this.player, yaw = this.track.sample(car.s).yaw;
      this.wrongWayTime = Math.cos(M.angle(car.yaw - yaw)) < -0.45 && car.speed > 3 ? this.wrongWayTime + dt : Math.max(0, this.wrongWayTime - dt * 2);
      this.flag = car.pitActive || car.pitLimiter ? 'PIT LIMITER' : this.wrongWayTime > 1.4 ? 'WRONG WAY' : car.surface === 'gravel' ? 'YELLOW FLAG' : this.cars.some(c => c.finished) ? 'CHEQUERED FLAG' : 'GREEN FLAG';
      if (car.lastImpact > 0.35 && this.elapsed - this.lastImpactTime > 0.8) { this.lastImpactTime = this.elapsed; this.emit('impact', car.lastImpact); }
    }
    standings() {
      return this.cars.slice().sort((a, b) => a.finished && b.finished ? a.finishTime - b.finishTime : a.finished !== b.finished ? a.finished ? -1 : 1 : b.totalDistance - a.totalDistance);
    }
    finish() { this.state = 'finished'; this.emit('finish', this); }
    endSession() { if (this.player) this.finish(); }
  }
  A.Race = Race;
})(globalThis.Apex = globalThis.Apex || {});
