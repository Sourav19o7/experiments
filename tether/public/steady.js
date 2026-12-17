import { clamp } from './space.js';
import { smooth } from './body-math.js';

// Smooths hard while still and lightly while moving, then aims ahead by the time the webcam and the model took.
export class Steady {
  constructor(length, { calm, quick, moving, spring = 45, foresee = 0.5, carry = 0.3 }) {
    for (const name of ['value', 'now', 'speed', 'lead', 'glide']) this[name] = new Float32Array(length);
    Object.assign(this, { calm, quick, moving, spring, foresee, carry, empty: true });
  }

  follow(next, dt, stride = 3) {
    if (this.empty) {
      this.value.set(next);
      this.now.set(next);
      for (const name of ['speed', 'lead', 'glide']) this[name].fill(0);
      this.empty = false;
      return;
    }
    const drift = 1 - Math.exp(-dt * 2 * Math.PI);
    const alert = 1 - Math.exp(-dt * 22);
    for (let i = 0; i < next.length; i += stride) {
      let pace = 0;
      for (let k = i; k < i + 3; k++) {
        const rate = (next[k] - this.value[k]) / dt;
        this.speed[k] += (rate - this.speed[k]) * drift;
        this.lead[k] += (rate - this.lead[k]) * alert;
        pace += this.speed[k] ** 2;
      }
      const ease = 1 - Math.exp(-dt * 2 * Math.PI * (this.calm + this.quick * Math.sqrt(pace)));
      for (let k = i; k < i + 3; k++) this.value[k] += (next[k] - this.value[k]) * ease;
      if (stride > 3) this.value[i + 3] += (next[i + 3] - this.value[i + 3]) * (1 - Math.exp(-dt * 8));
    }
  }

  // A critically damped spring, so the drawn speed never jumps when a new webcam frame lands.
  chase(dt, age, stride = 3) {
    const w = this.spring;
    const decay = Math.exp(-w * dt);
    const ahead = clamp(age, 0, 0.14) * this.foresee;
    for (let i = 0; i < this.value.length; i += stride) {
      const pace = Math.hypot(this.lead[i], this.lead[i + 1], this.lead[i + 2]);
      const sure = smooth(this.moving, this.moving * 4, pace);
      for (let k = i; k < i + 3; k++) {
        const drive = this.lead[k] * sure * this.carry;
        const goal = this.value[k] + this.lead[k] * sure * ahead;
        const gap = this.now[k] - goal;
        const rush = this.glide[k] - drive;
        const pull = (rush + w * gap) * dt;
        this.now[k] = goal + (gap + pull) * decay;
        this.glide[k] = drive + (rush - w * pull) * decay;
      }
      if (stride > 3) this.now[i + 3] = this.value[i + 3];
    }
  }
}
