(function (A) {
  'use strict';
  const M = A.Math;
  // All sounds are synthesized locally. No downloaded audio or autoplay is required.
  class Audio {
    constructor(volume = 0.55) {
      this.volume = M.clamp(Number(volume) || 0, 0, 1);
      this.muted = false; this.context = null; this.ready = false; this.lastGear = 1;
      this.supported = Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
      this.opponents = [];
    }
    unlock() {
      if (!this.supported) return Promise.resolve(false);
      try {
        if (!this.context) this.build();
        const resume = this.context.state === 'suspended' ? this.context.resume() : Promise.resolve();
        return Promise.resolve(resume).then(() => { this.ready = true; return true; }).catch(() => false);
      } catch (error) {
        console.warn('Audio unavailable; racing will continue without sound.', error);
        this.supported = false; return Promise.resolve(false);
      }
    }
    build() {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      const ctx = this.context = new Context();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16; compressor.knee.value = 20; compressor.ratio.value = 5;
      compressor.attack.value = 0.008; compressor.release.value = 0.15;
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume * 0.65;
      this.bus = compressor; compressor.connect(this.master); this.master.connect(ctx.destination);
      const real = new Float32Array(18), imaginary = new Float32Array(18);
      for (let n = 1; n < imaginary.length; n++) imaginary[n] = Math.exp(-n * 0.11) / n;
      const engineWave = ctx.createPeriodicWave(real, imaginary);
      this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
      this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 1800;
      this.engineGain.connect(this.engineFilter); this.engineFilter.connect(this.bus);
      this.engine = [];
      for (const [ratio, level, detune] of [[1, 0.57, -3], [2, 0.22, 4], [0.5, 0.27, 0]]) {
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        oscillator.setPeriodicWave(engineWave); oscillator.frequency.value = 220 * ratio; oscillator.detune.value = detune;
        gain.gain.value = level; oscillator.connect(gain); gain.connect(this.engineGain); oscillator.start();
        this.engine.push({ oscillator, ratio });
      }
      const length = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noise.getChannelData(0), random = M.rng(593);
      for (let i = 0; i < length; i++) data[i] = random() * 2 - 1;
      this.wind = this.noiseChannel('lowpass', 1600, 0.6);
      this.tires = this.noiseChannel('bandpass', 950, 1.1);
      this.gravel = this.noiseChannel('lowpass', 550, 0.5);
      this.rain = this.noiseChannel('highpass', 1400, 0.5);
      for (let i = 0; i < 3; i++) {
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
        oscillator.setPeriodicWave(engineWave); oscillator.frequency.value = 230; gain.gain.value = 0;
        oscillator.connect(gain); gain.connect(pan); pan.connect(this.bus); oscillator.start();
        this.opponents.push({ oscillator, gain, pan });
      }
    }
    noiseChannel(type, frequency, q) {
      const ctx = this.context, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = this.noise; source.loop = true; filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
      gain.gain.value = 0; source.connect(filter); filter.connect(gain); gain.connect(this.bus); source.start();
      return { source, filter, gain };
    }
    target(parameter, value, rate = 0.04) {
      if (!this.context || !Number.isFinite(value)) return;
      parameter.setTargetAtTime(value, this.context.currentTime, rate);
    }
    setVolume(volume) {
      this.volume = M.clamp(Number(volume) || 0, 0, 1);
      if (this.master) this.target(this.master.gain, this.muted ? 0 : this.volume * 0.65, 0.025);
    }
    toggleMute() {
      this.muted = !this.muted; this.setVolume(this.volume); return this.muted;
    }
    stop() {
      if (!this.context) return;
      this.target(this.engineGain.gain, 0, 0.015);
      for (const channel of [this.wind, this.tires, this.gravel, this.rain]) this.target(channel.gain.gain, 0, 0.015);
      this.opponents.forEach(voice => this.target(voice.gain.gain, 0, 0.015));
    }
    update(race) {
      if (!this.ready || !this.context || this.context.state !== 'running') return;
      const active = ['running', 'countdown'].includes(race.state), car = race.player;
      if (!active || !car) { this.stop(); return; }
      const onGrid = race.state === 'countdown';
      const throttle = onGrid ? 0.22 : car.throttle;
      const rpm = onGrid ? car.spec.idleRpm + car.spec.rpmRange * 0.16 : car.rpm;
      const frequency = M.clamp(rpm / 60 * car.spec.audioPitch, 55, 720);
      this.engine.forEach(voice => this.target(voice.oscillator.frequency, frequency * voice.ratio, 0.018));
      this.target(this.engineGain.gain, car.pitServicing ? 0.025 : (0.13 + throttle * 0.16 + (car.boost ? 0.04 : 0)) * car.spec.audioLevel * (car.shiftTimer > 0 ? 0.6 : 1));
      this.target(this.engineFilter.frequency, (1000 + throttle * 1800 + rpm * 0.085) * car.spec.audioFilter);
      this.target(this.wind.gain.gain, Math.min(0.095, car.speed * 0.001));
      this.target(this.wind.filter.frequency, 600 + car.speed * 32);
      const scrub = M.clamp((car.slip - 0.09) * car.speed * 0.007, 0, 0.15);
      this.target(this.tires.gain.gain, car.surface === 'gravel' ? 0 : scrub);
      this.target(this.tires.filter.frequency, 650 + Math.min(900, car.speed * 11));
      this.target(this.gravel.gain.gain, car.surface === 'gravel' ? Math.min(0.19, car.speed * 0.004) : 0);
      this.target(this.rain.gain.gain, car.weather === 'wet' ? 0.025 + car.speed * 0.00035 : 0);
      if (car.gear !== this.lastGear && !onGrid) this.tone(car.gear > this.lastGear ? 530 : 330, 0.055, 0.035, 'triangle');
      this.lastGear = car.gear;
      const nearby = race.cars.filter(other => other !== car).map(other => ({ car: other, distance: Math.hypot(other.x - car.x, other.z - car.z) })).sort((a, b) => a.distance - b.distance);
      this.opponents.forEach((voice, index) => {
        const other = nearby[index];
        if (!other || other.distance > 110) { this.target(voice.gain.gain, 0); return; }
        const lateral = (other.car.x - car.x) * Math.cos(car.yaw) - (other.car.z - car.z) * Math.sin(car.yaw);
        if (voice.pan.pan) this.target(voice.pan.pan, M.clamp(lateral / Math.max(5, other.distance), -1, 1));
        this.target(voice.oscillator.frequency, M.clamp(other.car.rpm / 60 * other.car.spec.audioPitch, 55, 720));
        this.target(voice.gain.gain, (0.025 + other.car.throttle * 0.025) / (1 + other.distance * 0.055));
      });
    }
    tone(frequency, duration = 0.1, volume = 0.08, type = 'sine', delay = 0) {
      if (!this.ready || this.muted || !this.context || this.context.state !== 'running') return;
      const ctx = this.context, time = ctx.currentTime + delay, oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = type; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, time); gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(gain); gain.connect(this.bus); oscillator.start(time); oscillator.stop(time + duration + 0.02);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    }
    impact(strength = 0.5) {
      if (!this.ready || this.muted || !this.context || this.context.state !== 'running') return;
      const ctx = this.context, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = this.noise; filter.type = 'lowpass'; filter.frequency.value = 600;
      gain.gain.setValueAtTime(M.clamp(strength, 0.1, 1) * 0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
      source.connect(filter); filter.connect(gain); gain.connect(this.bus); source.start(); source.stop(ctx.currentTime + 0.26);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
      this.tone(65, 0.17, strength * 0.2, 'triangle');
    }
    event(type, data) {
      if (type === 'light') this.tone(620, 0.12, 0.1, 'square');
      if (type === 'go') { this.tone(1050, 0.22, 0.12, 'triangle'); this.tone(1500, 0.2, 0.07, 'sine', 0.09); }
      if (type === 'impact') this.impact(data);
      if (type === 'pitService') { this.tone(800, 0.1, 0.07); this.tone(900, 0.12, 0.06, 'square', 0.22); }
      if (type === 'pitExit') this.tone(1200, 0.1, 0.06);
      if (type === 'lap' && data?.personalBest) [880, 1100, 1320].forEach((f, i) => this.tone(f, 0.16, 0.065, 'sine', i * 0.11));
      if (type === 'finish') [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.22, 0.07, 'triangle', i * 0.14));
    }
    dispose() { this.stop(); if (this.context) this.context.close().catch(() => {}); this.ready = false; }
  }
  A.Audio = Audio;
})(globalThis.Apex = globalThis.Apex || {});
