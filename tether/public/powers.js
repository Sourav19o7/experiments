import { add, dot, mix, size, sub, times, unit } from './body-math.js';

export const POWERS = {
  laser: { name: 'Laser', how: 'Point with one finger', color: '#ff3b4e' },
  fire: { name: 'Fire', how: 'Hold an open palm up', color: '#ff7a1f' },
  ball: { name: 'Energy ball', how: 'Cup both hands, then pull them apart', color: '#39c6ff' },
  push: { name: 'Force push', how: 'Push an open palm at the screen', color: '#a9b8ff' },
  shield: { name: 'Shield', how: 'Cross your arms', color: '#4dffd2' },
  lightning: { name: 'Lightning', how: 'Raise one fist, then strike down', color: '#b48cff' },
  slow: { name: 'Slow time', how: 'Show two fingers', color: '#ffd45a' },
};

const BURN_TIME = 0.55;
const FULL_CHARGE = 1.3;
const PUSH_REST = 0.9;
// Metres a second: a hand swinging faster than this is too blurred to read, or is just waving.
const SWINGING = 1.1;

// A gesture has to last a moment to start, and be gone a moment to stop, because single frames are misread.
class Hold {
  constructor(start, stop) { Object.assign(this, { start, stop, on: false, time: 0 }); }

  step(dt, seen) {
    this.time = seen === this.on ? 0 : this.time + dt;
    const began = !this.on && this.time >= this.start;
    const ended = this.on && this.time >= this.stop;
    if (began || ended) { this.on = began; this.time = 0; }
    return { began, ended };
  }
}

const fingers = ({ straight: [, index, middle, ring, little] }) => ({ index, middle, others: Math.max(ring, little) });
const seenHand = (palm) => palm.shown > 0.6;

export const poses = {
  pointing(palm) {
    const f = fingers(palm);
    return seenHand(palm) && f.index > 0.75 && f.middle < 0.5 && f.others < 0.5;
  },
  twoFingers(palm) {
    const f = fingers(palm);
    return seenHand(palm) && f.index > 0.7 && f.middle > 0.7 && f.others < 0.45 && palm.along[1] > 0.5;
  },
  open(palm) { return seenHand(palm) && Math.min(...palm.straight.slice(1)) > 0.5; },
  palmUp(palm) { return poses.open(palm) && palm.out[1] > 0.5; },
  facingYou(palm) { return poses.open(palm) && palm.out[2] > 0.55; },
  fist(palm) { return palm.shown > 0.5 && palm.closed > 0.7; },
};

// The body model sees folded arms as wrists that only just pass each other, and wavers about it.
const crossed = ({ asSeen: J, metre }, already) => {
  const across = unit(sub(J[12], J[11]));
  const past = (p) => dot(sub(p, J[11]), across) / size(sub(J[12], J[11]));
  const [left, right] = [J[15], J[16]];
  return past(left) - past(right) > (already ? -0.08 : 0.05) && Math.min(past(right), 1 - past(left)) > -0.35
    && left[1] > J[13][1] - 0.05 * metre && right[1] > J[14][1] - 0.05 * metre
    && Math.abs(left[1] - right[1]) < 0.22 * metre;
};

export class Powers {
  constructor() {
    this.clock = 0;
    this.hands = [0, 1].map(() => ({
      point: new Hold(0.16, 0.22), up: new Hold(0.2, 0.25), two: new Hold(0.22, 0.3), fist: new Hold(0.16, 0.2),
      reach: null, pushed: -Infinity, before: null, v: [0, 0, 0], beam: null, flame: 0, storm: 0,
    }));
    this.cross = new Hold(0.15, 0.3);
    this.cup = new Hold(0.22, 0.2);
    this.charge = 0;
    this.ball = null;
    this.flying = [];
    this.shield = { at: [0, 0, 0], r: 1, on: 0 };
    this.slow = 0;
    this.active = new Set();
    this.raised = [false, false];
  }

  // Hands held above the head belong to lightning and the mountains, so they do not grab either.
  get busy() { return this.hands.map((h, side) => this.cup.on || this.cross.on || h.point.on || h.two.on || h.up.on || this.raised[side]); }

  step(dt, body, moons, ground = -3) {
    this.clock += dt;
    const events = [];
    this.active = new Set();
    if (!body) this.#rest();
    else this.#read(dt, body, moons, ground, events);
    this.slow += ((this.active.has('slow') ? 1 : 0) - this.slow) * (1 - Math.exp(-dt * 6));
    this.shield.on += ((this.active.has('shield') ? 1 : 0) - this.shield.on) * (1 - Math.exp(-dt * 9));
    if (this.shield.on > 0.3) for (const hit of moons.repel(this.shield.at, this.shield.r)) events.push({ kind: 'deflect', ...hit });
    this.#fly(dt, body?.metre ?? 3, moons, events);
    return events;
  }

  #rest() {
    for (const h of this.hands) {
      for (const hold of [h.point, h.up, h.two, h.fist]) { hold.on = false; hold.time = 0; }
      Object.assign(h, { beam: null, flame: 0, storm: 0, reach: null, before: null });
    }
    Object.assign(this.cross, { on: false, time: 0 });
    Object.assign(this.cup, { on: false, time: 0 });
    Object.assign(this, { charge: 0, ball: null, raised: [false, false] });
  }

  #read(dt, body, moons, ground, events) {
    const { palms, metre, head } = body;
    palms.forEach((palm, side) => {
      const h = this.hands[side];
      const at = palm.at;
      const v = h.before ? times(sub(at, h.before), 1 / dt / metre) : [0, 0, 0];
      h.v = mix(h.v, v, 1 - Math.exp(-dt * 18));
      h.before = at;
    });
    const above = palms.map((p) => p.sure > 0.5 && p.at[1] - head.at[1] > 0.16 * metre);
    this.raised = above;

    this.cross.step(dt, Math.min(palms[0].sure, palms[1].sure) > 0.5 && crossed(body, this.cross.on));
    if (this.cross.on) {
      this.active.add('shield');
      this.shield.at = add(body.chest, [0, 0, 1], 0.1 * metre);
      this.shield.r = 0.78 * metre;
    }
    this.#cupped(dt, body, moons, events);
    const taken = this.cross.on || this.cup.on;
    palms.forEach((palm, side) => {
      const h = this.hands[side];
      const holding = moons.list.some((m) => m.held === `hand${side}`);
      this.#laser(dt, h, palm, side, !taken && !holding, body, moons, events);
      this.#fire(dt, h, palm, !taken && !holding && !above[side]);
      this.#push(dt, h, palm, side, !taken && !holding, body, moons, events);
      if (!taken && !holding && !above[1 - side]) this.#storm(dt, h, palm, side, above[side], ground, moons, events);
      else h.storm = 0;
      h.two.step(dt, !taken && !h.point.on && poses.twoFingers(palm));
      if (h.two.on) this.active.add('slow');
    });
  }

  #cupped(dt, body, moons, events) {
    const { palms: [a, b], metre, asSeen: J } = body;
    const apart = sub(b.asSeen, a.asSeen);
    const gap = size(apart) / metre;
    const way = unit(apart);
    const inward = (dot(a.out, way) - dot(b.out, way)) / 2;
    const ready = Math.min(a.sure, b.sure) > 0.5 && Math.min(a.asSeen[1] - J[13][1], b.asSeen[1] - J[14][1]) > -0.12 * metre;
    const starting = ready && !this.cross.on && gap < 0.42 && inward > 0.25 && Math.min(a.shown, b.shown) > 0.5 && Math.max(a.closed, b.closed) < 0.6;
    const keeping = ready && !this.cross.on && gap < 0.42 + 0.4 * this.charge;
    const { ended } = this.cup.step(dt, this.cup.on ? keeping : starting);
    if (this.cup.on) {
      this.active.add('ball');
      this.charge = Math.min(1, this.charge + dt / FULL_CHARGE);
      const at = add(mix(a.at, b.at, 0.5), [0, 0, 0.04 * metre]);
      this.ball = { at, r: metre * (0.03 + 0.085 * this.charge) * (1 + 0.04 * Math.sin(this.clock * 31)), gap, charge: this.charge };
    } else if (ended && this.ball) {
      if (this.charge > 0.35) {
        const { at, r } = this.ball;
        const near = moons.whole.filter((m) => m.held === null).sort((p, q) => size(sub(p.p, at)) - size(sub(q.p, at)))[0];
        const thrown = mix(this.hands[0].v, this.hands[1].v, 0.5);
        const aim = near ? unit(sub(near.p, at)) : [0, 0.2, -1];
        this.flying.push({ at, r, charge: this.charge, age: 0, prey: near ?? null, v: times(unit(add(aim, thrown, 0.25)), 2.6 * metre) });
        events.push({ kind: 'launch', at, color: POWERS.ball.color, strength: this.charge });
      }
      this.charge = 0;
      this.ball = null;
    }
  }

  #fly(dt, metre, moons, events) {
    this.flying = this.flying.filter((ball) => {
      ball.age += dt;
      const prey = ball.prey?.gone > 0 ? null : ball.prey;
      if (prey) ball.v = mix(ball.v, times(unit(sub(prey.p, ball.at)), (2.6 + 5 * ball.age) * metre), 1 - Math.exp(-dt * 7));
      ball.at = add(ball.at, ball.v, dt);
      const struck = moons.whole.find((m) => size(sub(m.p, ball.at)) < m.r + ball.r + size(ball.v) * dt);
      if (!struck && ball.age < 1.6) return true;
      if (struck) events.push(moons.shatter(struck));
      moons.push(ball.at, 0.6 + 0.9 * ball.charge);
      events.push({ kind: 'explode', at: ball.at, color: POWERS.ball.color, strength: 0.5 + 0.5 * ball.charge });
      return false;
    });
  }

  #laser(dt, h, palm, side, free, { metre }, moons, events) {
    const { began } = h.point.step(dt, free && poses.pointing(palm));
    if (!h.point.on) { h.beam = null; return; }
    this.active.add('laser');
    // Depth along a finger is a guess, so the beam leans toward whatever it nearly points at.
    let way = unit(add(palm.aim, [0, 0, -0.15 * Math.abs(palm.aim[2])]));
    if (h.beam) way = unit(mix(h.beam.way, way, 1 - Math.exp(-dt * 16)));
    const from = palm.tip;
    const flat = unit([way[0], way[1], 0]);
    const target = moons.whole.filter((m) => m.held === null).map((m) => {
      const off = sub(m.p, from);
      const along = off[0] * flat[0] + off[1] * flat[1];
      return { m, along, beside: Math.abs(off[0] * flat[1] - off[1] * flat[0]) - m.r };
    }).filter(({ along, beside }) => along > 0 && Math.hypot(way[0], way[1]) > 0.35 && beside < 0.1 * metre + along * 0.14).sort((p, q) => p.along - q.along)[0]?.m ?? null;
    let to = add(from, way, 14);
    if (target) {
      const hit = unit(sub(from, target.p));
      to = add(target.p, hit, target.r * 0.9);
      target.heat += dt * (0.6 + 1 / BURN_TIME);
      target.glow = Math.max(target.glow, Math.min(1, target.heat));
      target.v = add(target.v, hit, -1.6 * dt);
      if (target.heat >= 1) events.push(moons.shatter(target));
    }
    h.beam = { from, to, way, hit: Boolean(target) };
    if (began) events.push({ kind: 'cast', at: from, color: POWERS.laser.color, strength: 0.3, side });
  }

  #fire(dt, h, palm, free) {
    h.up.step(dt, free && poses.palmUp(palm) && (h.up.on || size(h.v) < SWINGING));
    h.flame += ((h.up.on ? 1 : 0) - h.flame) * (1 - Math.exp(-dt * (h.up.on ? 5 : 9)));
    if (h.up.on) this.active.add('fire');
  }

  #push(dt, h, palm, side, free, body, moons, events) {
    const reach = palm.asSeen[2] / body.metre - body.chest[2] / body.metre;
    const span = palm.size / body.metre;
    if (!h.reach) h.reach = { z: reach, span };
    h.swing = Math.max(Math.hypot(h.v[0], h.v[1]), (h.swing ?? 0) * Math.exp(-dt * 5));
    const thrust = (reach - h.reach.z) / 0.14 + (span / h.reach.span - 1) / 0.22;
    const follow = 1 - Math.exp(-dt * 3.2);
    h.reach.z += (reach - h.reach.z) * follow;
    h.reach.span += (span - h.reach.span) * follow;
    if (this.clock - h.pushed < 0.5) this.active.add('push');
    if (!free || !poses.facingYou(palm) || thrust < 1 || h.swing > SWINGING || this.clock - h.pushed < PUSH_REST) return;
    h.pushed = this.clock;
    this.active.add('push');
    const from = palm.at;
    moons.blast(from, unit(add(palm.out, sub(from, body.chest), 0.4 / body.metre)), 1);
    moons.push(from, 0.9);
    events.push({ kind: 'push', at: from, way: palm.out, color: POWERS.push.color, strength: 1 });
  }

  #storm(dt, h, palm, side, above, ground, moons, events) {
    h.fist.step(dt, poses.fist(palm));
    if (above && h.fist.on) {
      h.storm = Math.min(1, h.storm + dt / 0.6);
      this.active.add('lightning');
    } else if (h.storm > 0.45 && !above && h.fist.on) {
      const at = [palm.at[0], ground, Math.min(palm.at[2], 0)];
      for (const moon of moons.whole.filter((m) => m.held === null).sort((p, q) => size(sub(p.p, palm.at)) - size(sub(q.p, palm.at))).slice(0, 2)) events.push(moons.shatter(moon));
      moons.push(palm.at, 1);
      events.push({ kind: 'strike', at, hand: palm.at, color: POWERS.lightning.color, strength: h.storm, side });
      h.storm = 0;
    } else h.storm = Math.max(0, h.storm - dt * 3);
  }
}
