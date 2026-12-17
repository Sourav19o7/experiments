import { TAN_HALF_FOV, clamp } from './space.js';

const LOST_AFTER = 0.6;

const sizeOf = (d) => ({ x: d.x * d.d * TAN_HALF_FOV, y: (d.y * d.d * TAN_HALF_FOV) / d.aspect, z: d.d });
const otherHand = (a, b) => a.side !== undefined && b.side !== undefined && a.side !== b.side;
const gap = (a, b) => (otherHand(a, b) ? Infinity : Math.hypot(a.x - b.x, (a.y - b.y) / a.aspect));

export class Tracks {
  constructor() { this.list = []; this.next = 1; }

  update(detections, now) {
    const open = [...detections];
    for (const track of this.list) {
      let best = -1;
      let bestGap = 0.45;
      open.forEach((d, i) => {
        const g = gap(d, track);
        if (g < bestGap) { best = i; bestGap = g; }
      });
      if (best < 0) continue;
      this.#follow(track, open.splice(best, 1)[0], now);
    }
    for (const d of open) {
      this.list.push({ ...d, id: this.next++, seen: now, speed: 0, phoneLike: d.phoneLike ?? 0 });
    }
    this.list = this.list.filter((t) => now - t.seen < LOST_AFTER);
    return this.list;
  }

  #follow(track, d, now) {
    const dt = clamp(now - track.seen, 0.01, 0.5);
    const before = sizeOf(track);
    const moved = Math.hypot(d.x - track.x, d.y - track.y);
    const ease = 1 - Math.exp(-dt * (9 + 60 * moved));
    track.x += (d.x - track.x) * ease;
    track.y += (d.y - track.y) * ease;
    track.d += (d.d - track.d) * (1 - Math.exp(-dt * 7));
    track.aspect = d.aspect;
    track.side = d.side;
    const after = sizeOf(track);
    const speed = Math.hypot(after.x - before.x, after.y - before.y, (after.z - before.z) * 0.5) / dt;
    track.speed += (speed - track.speed) * (1 - Math.exp(-dt * 10));
    track.phoneLike += ((d.phoneLike ?? 0) - track.phoneLike) * (1 - Math.exp(-dt * 3));
    track.seen = now;
  }
}

// Every phone looks alike to the webcam, so each one is matched to the tracked hand that moves when its own sensors say it moves.
export class Matcher {
  constructor() { this.evidence = new Map(); this.held = new Map(); }

  update(devices, tracks, dt) {
    const alive = new Set();
    const pairs = [];
    for (const device of devices) {
      for (const track of tracks) {
        const key = `${device.id}|${track.id}`;
        alive.add(key);
        const a = Math.tanh(track.speed / 0.3);
        const b = Math.tanh(device.motion / 0.8);
        const agreement = 1.6 * a * b - 0.8 * Math.abs(a - b);
        const looks = track.phoneLike > 0.5 ? 0.8 : 0;
        const e = clamp((this.evidence.get(key) ?? 0) + (agreement + looks) * dt, -1, 1);
        this.evidence.set(key, e);
        const bonus = this.held.get(device.id) === track.id ? 0.35 : 0;
        pairs.push({ device: device.id, track: track.id, score: e + bonus });
      }
    }
    for (const key of this.evidence.keys()) if (!alive.has(key)) this.evidence.delete(key);

    this.held.clear();
    const taken = new Set();
    for (const p of pairs.sort((l, r) => r.score - l.score)) {
      if (p.score < 0.3 || this.held.has(p.device) || taken.has(p.track)) continue;
      this.held.set(p.device, p.track);
      taken.add(p.track);
    }
    return this.held;
  }
}
