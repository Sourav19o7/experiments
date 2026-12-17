import { clamp } from './space.js';
import { add, cross, dot, mix, size, smooth, sub, times, unit } from './body-math.js';

const FASTEST = 13;
const FALL = 2.4;
const COAST = 2.6;
const GRAB_REACH = 3.4;
const DEPTH_FORGIVEN = 2.6;
// A blurred hand flickers between fist and open, so either must last this long to count.
const HAND_SETTLES = 0.11;
const TOO_FAST_TO_READ = 6;

export const LOOKS = [
  { r: 0.40, color: '#ff9a5a', ring: true, home: [-1, 0.75, -0.2] },
  { r: 0.27, color: '#59d8e6', ring: false, home: [0.9, 1.05, 0.1] },
  { r: 0.20, color: '#ff6f9c', ring: false, home: [-0.72, 0.1, 0.35] },
  { r: 0.33, color: '#b9a4ff', ring: false, home: [1.25, 0.3, -0.4] },
  { r: 0.17, color: '#c9d2ff', ring: false, home: [0.62, -0.2, 0.4] },
  { r: 0.24, color: '#ffd36b', ring: true, home: [1.65, 0.95, -0.9] },
  { r: 0.22, color: '#9be08a', ring: false, home: [-1.6, 0.2, -0.7] },
  { r: 0.15, color: '#ff8f7a', ring: false, home: [-0.5, 1.2, -0.1] },
];

const spinBy = ([x, y, z, w], [ax, ay, az], dt) => {
  const q = [x + 0.5 * dt * (ax * w + ay * z - az * y), y + 0.5 * dt * (ay * w + az * x - ax * z), z + 0.5 * dt * (az * w + ax * y - ay * x), w - 0.5 * dt * (ax * x + ay * y + az * z)];
  const n = Math.hypot(...q);
  return q.map((c) => c / n);
};

// One webcam only guesses depth, so touching is judged on screen: the limb is moved along the line of sight to the moon's depth.
function touch(moon, limb, cameraZ) {
  const onto = (p) => {
    const s = (cameraZ - moon.p[2]) / Math.max(0.5, cameraZ - p[2]);
    return { x: p[0] * s, y: p[1] * s, s };
  };
  const a = onto(limb.a);
  const b = onto(limb.b);
  const along = [b.x - a.x, b.y - a.y];
  const t = clamp(((moon.p[0] - a.x) * along[0] + (moon.p[1] - a.y) * along[1]) / (along[0] ** 2 + along[1] ** 2 + 1e-9), 0, 1);
  if (Math.abs(limb.a[2] + (limb.b[2] - limb.a[2]) * t - moon.p[2]) > DEPTH_FORGIVEN) return null;
  const s = a.s + (b.s - a.s) * t;
  const off = [moon.p[0] - a.x - along[0] * t, moon.p[1] - a.y - along[1] * t, 0];
  const overlap = moon.r + limb.r * s - size(off);
  if (overlap <= 0) return null;
  return { n: unit(off), overlap, v: times(mix(limb.va, limb.vb, t), s) };
}

export class Moons {
  constructor() {
    this.centre = [0, 0.2, 0];
    this.reach = 2.4;
    this.clock = 0;
    this.past = new Map();
    this.grips = new Map();
    this.list = LOOKS.map((look, i) => ({
      ...look, p: add([0, 0.2, 0], times(look.home, 2.4)), v: [0, 0, 0], turn: [0, 0, 0, 1], glow: 0, held: null, free: Infinity, heat: 0, gone: 0, grown: 1,
      spin: [0.12, 0.3 + 0.05 * i, 0.05 * (i % 3)],
    }));
  }

  #velocity(key, p, dt) {
    const before = this.past.get(key);
    const seen = before && this.clock - before.clock < 0.2;
    const v = seen ? mix(before.v, times(sub(p, before.p), 1 / dt), 1 - Math.exp(-dt * 22)) : [0, 0, 0];
    this.past.set(key, { p, v, clock: this.clock });
    return v;
  }

  step(dt, { hands = [], limbs = [], ground, centre, reach, cameraZ, pace = 1 }) {
    this.clock += dt;
    const events = [];
    this.centre = mix(this.centre, centre, 1 - Math.exp(-dt * 1.1));
    this.reach += (reach - this.reach) * (1 - Math.exp(-dt * 1.1));
    const moving = limbs.map((limb) => ({ ...limb, va: this.#velocity(`${limb.name}a`, limb.a, dt), vb: this.#velocity(`${limb.name}b`, limb.b, dt) }));
    for (const hand of hands) this.#grip(dt, hand, cameraZ, events);
    for (const [key, grip] of this.grips) if (grip.moon && !hands.some((h) => h.key === key)) this.#drop(grip);
    for (const [i, moon] of this.list.entries()) {
      moon.glow *= Math.exp(-dt * 1.8);
      moon.heat = Math.max(0, moon.heat - dt * 0.6);
      if (moon.gone > 0) {
        moon.gone -= dt;
        if (moon.gone > 0) continue;
        Object.assign(moon, { p: add(this.centre, times(moon.home, this.reach)), v: [0, 0, 0], free: Infinity, glow: 1 });
      }
      moon.grown = Math.min(1, moon.grown + dt * 1.1);
      moon.turn = spinBy(moon.turn, moon.spin, dt * pace);
      if (moon.held === null) this.#float(dt * pace, moon, i, moving, ground, cameraZ, events);
    }
    this.#jostle(events);
    return events;
  }

  get whole() { return this.list.filter((m) => m.gone <= 0); }

  // Breaks a moon apart; it grows back in its place a little later.
  shatter(moon) {
    const grip = this.grips.get(moon.held);
    if (grip?.moon === moon) this.#drop(grip);
    const burst = { kind: 'shatter', at: [...moon.p], v: [...moon.v], r: moon.r, color: moon.color, strength: 0.8 };
    Object.assign(moon, { held: null, heat: 0, gone: 1.8, grown: 0 });
    return burst;
  }

  // Throws every moon inside a cone, hardest near its tip.
  blast(from, way, strength) {
    for (const moon of this.whole) {
      if (moon.held !== null) continue;
      const off = sub(moon.p, from);
      const near = Math.exp(-size(off) / 4.5) * smooth(0.1, 0.75, dot(unit(off), way));
      if (near < 0.03) continue;
      moon.v = this.#cap(add(moon.v, unit(add(unit(off), way, 1.5)), 22 * strength * near));
      Object.assign(moon, { free: 0, glow: 1 });
    }
  }

  // Keeps moons out of a ball, and says where they struck it.
  repel(centre, r) {
    return this.whole.filter((m) => m.held === null && size(sub(m.p, centre)) < r + m.r).map((moon) => {
      const n = unit(sub(moon.p, centre), [0, 0, 1]);
      const inward = Math.max(0, -dot(moon.v, n));
      moon.p = add(centre, n, r + moon.r);
      moon.v = this.#cap(add(moon.v, n, inward * 1.8 + 1.2));
      Object.assign(moon, { free: Math.min(moon.free, 0.6), glow: 1 });
      return { at: add(centre, n, r), color: moon.color, strength: clamp(0.3 + inward / 6, 0.3, 1) };
    });
  }

  take({ key, moon }) {
    Object.assign(this.#gripOf(key), { moon, since: this.clock });
    moon.held = key;
    moon.glow = 1;
  }

  #gripOf(key) {
    if (!this.grips.has(key)) this.grips.set(key, { openAt: -Infinity, moon: null, since: 0, shut: 0, loose: 0, swing: [0, 0, 0] });
    return this.grips.get(key);
  }

  #drop(grip) {
    grip.moon.held = null;
    grip.moon.free = 0;
    grip.moon = null;
  }

  #grip(dt, hand, cameraZ, events) {
    const grip = this.#gripOf(hand.key);
    const v = this.#velocity(hand.key, hand.at, dt);
    const settles = hand.settles ?? HAND_SETTLES;
    grip.shut = hand.closed > 0.75 ? grip.shut + dt : 0;
    grip.loose = hand.closed < 0.35 ? grip.loose + dt : 0;
    if (grip.loose > settles) grip.openAt = this.clock;
    if (grip.loose === 0) grip.swing = v;
    if (grip.shut > settles && !grip.moon && this.clock - grip.openAt < 0.7 && size(v) < TOO_FAST_TO_READ) {
      grip.openAt = -Infinity;
      const gap = (m) => {
        const s = (cameraZ - m.p[2]) / (cameraZ - hand.at[2]);
        return Math.hypot(m.p[0] - hand.at[0] * s, m.p[1] - hand.at[1] * s) - m.r;
      };
      const [moon] = this.whole.filter((m) => m.held === null && gap(m) < GRAB_REACH).sort((a, b) => gap(a) - gap(b));
      if (moon) {
        this.take({ key: hand.key, moon });
        events.push({ kind: 'grab', at: moon.p, color: moon.color, strength: 0.4 });
      }
    }
    const { moon } = grip;
    if (!moon) return;
    if (grip.loose > settles) {
      this.#drop(grip);
      moon.v = this.#cap(times(grip.swing, 1.25));
      moon.spin = times(cross([0, 0, 1], moon.v), -0.5);
      if (size(moon.v) > 2) events.push({ kind: 'throw', at: moon.p, color: moon.color, strength: 0.4 });
      return;
    }
    const pull = 5 + 17 * smooth(0, 0.5, this.clock - grip.since);
    const goal = add(hand.at, [0, 0, moon.r * 0.5]);
    moon.v = add(times(sub(goal, moon.p), pull), v, smooth(0.2, 0.6, this.clock - grip.since));
    moon.p = add(moon.p, moon.v, dt);
    moon.glow = Math.max(moon.glow, 0.22);
  }

  #float(dt, moon, i, limbs, ground, cameraZ, events) {
    moon.free += dt;
    const bob = [0.10 * Math.sin(this.clock * 0.5 + i * 2.1), 0.14 * Math.sin(this.clock * 0.7 + i * 1.3), 0.1 * Math.cos(this.clock * 0.4 + i)];
    const home = add(add(this.centre, times(moon.home, this.reach)), bob);
    const called = smooth(COAST * 0.6, COAST * 1.6, moon.free);
    moon.v = add(moon.v, sub(home, moon.p), 1.7 * called * dt);
    moon.v = add(moon.v, [0, -FALL * (1 - called), 0], dt);
    moon.v = times(moon.v, Math.exp(-dt * (0.12 + 1.5 * called)));
    moon.p = add(moon.p, moon.v, dt);

    for (const limb of limbs) {
      const hit = touch(moon, limb, cameraZ);
      if (!hit) continue;
      moon.p = add(moon.p, hit.n, hit.overlap * (1 - Math.exp(-dt * 30)));
      const closing = dot(sub(hit.v, moon.v), hit.n);
      if (closing <= 0) continue;
      moon.v = this.#cap(add(add(moon.v, hit.n, closing * 1.35), hit.v, 0.1));
      moon.spin = times(cross(hit.n, hit.v), 1.2);
      if (closing > 1.2) {
        moon.free = 0;
        moon.glow = 1;
        events.push({ kind: 'hit', at: moon.p, color: moon.color, strength: clamp(closing / 9, 0.2, 1) });
      }
    }

    const floor = ground(moon.p[0], moon.p[2]) + moon.r;
    if (moon.p[1] < floor) {
      moon.p[1] = floor;
      if (moon.v[1] < -0.9) events.push({ kind: 'land', at: moon.p, color: moon.color, strength: clamp(-moon.v[1] / 7, 0.25, 1) });
      moon.v = [moon.v[0] * 0.9, Math.abs(moon.v[1]) * 0.62, moon.v[2] * 0.9];
    }
  }

  #jostle(events) {
    this.whole.forEach((a, i, whole) => whole.slice(i + 1).forEach((b) => {
      const off = sub(b.p, a.p);
      const overlap = a.r + b.r - size(off);
      if (overlap <= 0) return;
      const n = unit(off);
      const weigh = (m) => (m.held === null ? m.r ** 3 : 1e3);
      const [ma, mb] = [weigh(a), weigh(b)];
      a.p = add(a.p, n, (-overlap * mb) / (ma + mb));
      b.p = add(b.p, n, (overlap * ma) / (ma + mb));
      const closing = dot(sub(a.v, b.v), n);
      if (closing <= 0) return;
      const push = (1.7 * closing * ma * mb) / (ma + mb);
      if (a.held === null) a.v = this.#cap(add(a.v, n, -push / ma));
      if (b.held === null) b.v = this.#cap(add(b.v, n, push / mb));
      if (closing < 0.8) return;
      for (const m of [a, b]) { m.glow = 1; if (m.held === null) m.free = 0; }
      events.push({ kind: 'clack', at: mix(a.p, b.p, 0.5), color: b.color, strength: clamp(closing / 8, 0.1, 0.7) });
    }));
  }

  // A pulse from a phone, a clap of the ground or a click pushes everything near it outward.
  push(at, strength) {
    for (const moon of this.whole) {
      if (moon.held !== null) continue;
      const off = sub(moon.p, at);
      const near = Math.exp(-dot(off, off) / 14);
      moon.v = this.#cap(add(moon.v, unit([off[0], off[1] + 0.4, off[2] * 0.3]), 6 * strength * near));
      moon.glow = Math.max(moon.glow, near);
      moon.free = Math.min(moon.free, near > 0.15 ? 0.8 : Infinity);
    }
  }

  #cap(v) {
    const pace = size(v);
    return pace > FASTEST ? times(v, FASTEST / pace) : v;
  }
}
