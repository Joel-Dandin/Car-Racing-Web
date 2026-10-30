(function (A) {
  'use strict';
  const M = A.Math;
  class Input {
    constructor(onAction) {
      this.keys = new Set(); this.touch = { steer: 0, throttle: 0, brake: 0, boost: false, drs: false };
      this.steer = 0; this.onAction = onAction; this.enabled = false; this.gamepadName = '';
      this.padButtons = []; this.pointerControls = new Map();
      this.steeringResponse = 1; this.gamepadDeadzone = 0.12;
      const actions = { Escape: 'pause', KeyC: 'camera', KeyR: 'reset', KeyP: 'pit', KeyL: 'limiter', KeyM: 'mute', KeyO: 'options', KeyF: 'fullscreen', KeyQ: 'shiftDown', KeyE: 'shiftUp', F1: 'help' };
      window.addEventListener('keydown', e => {
        const editing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '');
        if (editing && e.code !== 'Escape') return;
        if (this.enabled && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F1'].includes(e.code)) e.preventDefault();
        this.keys.add(e.code);
        if (actions[e.code]) {
          e.preventDefault();
          if (!e.repeat) this.onAction(actions[e.code]);
        }
      });
      window.addEventListener('keyup', e => this.keys.delete(e.code));
      window.addEventListener('blur', () => { this.clear(); this.onAction('blur'); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { this.clear(); this.onAction('blur'); } });
      this.bindTouch();
    }
    configure(settings) {
      this.steeringResponse = M.clamp(Number(settings.steeringResponse) || 1, 0.6, 1.5);
      this.gamepadDeadzone = M.clamp(Number(settings.gamepadDeadzone) || 0.12, 0.05, 0.25);
    }
    clear() {
      this.keys.clear(); this.steer = 0;
      this.touch = { steer: 0, throttle: 0, brake: 0, boost: false, drs: false };
      this.pointerControls.clear();
      document.querySelectorAll('.touch-button.pressed').forEach(el => el.classList.remove('pressed'));
    }
    bindTouch() {
      document.querySelectorAll('[data-drive]').forEach(button => {
        const control = button.dataset.drive;
        button.addEventListener('pointerdown', e => {
          e.preventDefault(); button.setPointerCapture(e.pointerId);
          this.pointerControls.set(e.pointerId, control); button.classList.add('pressed'); this.updateTouch();
        });
        const release = e => { this.pointerControls.delete(e.pointerId); button.classList.remove('pressed'); this.updateTouch(); };
        button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
      });
    }
    updateTouch() {
      const active = Array.from(this.pointerControls.values());
      this.touch.steer = (active.includes('right') ? 1 : 0) - (active.includes('left') ? 1 : 0);
      for (const key of ['throttle', 'brake', 'boost', 'drs']) this.touch[key] = active.includes(key) ? 1 : 0;
    }
    sample(dt) {
      const down = (...keys) => keys.some(k => this.keys.has(k));
      let steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      let throttle = down('KeyW', 'ArrowUp') ? 1 : 0, brake = down('KeyS', 'ArrowDown') ? 1 : 0;
      let boost = down('Space'), drs = down('ShiftLeft', 'ShiftRight'), rearView = down('KeyV');
      steer = this.touch.steer || steer; throttle = Math.max(throttle, this.touch.throttle); brake = Math.max(brake, this.touch.brake);
      boost = boost || this.touch.boost; drs = drs || this.touch.drs;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = Array.from(pads).find(Boolean);
      this.gamepadName = pad ? pad.id : '';
      if (pad) {
        const deadZone = x => Math.abs(x) < this.gamepadDeadzone ? 0 : Math.sign(x) * (Math.abs(x) - this.gamepadDeadzone) / (1 - this.gamepadDeadzone);
        if (Math.abs(pad.axes[0]) > this.gamepadDeadzone) steer = deadZone(pad.axes[0]);
        throttle = Math.max(throttle, pad.buttons[7]?.value || 0);
        brake = Math.max(brake, pad.buttons[6]?.value || 0);
        boost = boost || pad.buttons[0]?.pressed; drs = drs || pad.buttons[1]?.pressed;
        rearView = rearView || pad.buttons[3]?.pressed;
        const map = { 4: 'shiftDown', 5: 'shiftUp', 8: 'reset', 9: 'pause', 2: 'camera' };
        for (const [index, action] of Object.entries(map)) {
          const pressed = Boolean(pad.buttons[index]?.pressed);
          if (pressed && !this.padButtons[index]) this.onAction(action);
          this.padButtons[index] = pressed;
        }
      } else this.padButtons = [];
      // The car faces local +Z: positive physics yaw turns left in the forward view.
      // Convert device axes once here so keyboard, touch, and gamepad agree.
      this.steer = M.damp(this.steer, -steer, (Math.abs(steer) > 0 ? 7 : 10) * this.steeringResponse, dt);
      return { steer: this.steer, throttle, brake, boost: Boolean(boost), drs: Boolean(drs), rearView: Boolean(rearView) };
    }
  }
  A.Input = Input;
})(globalThis.Apex = globalThis.Apex || {});
