import { PHONE_LENGTH, TAN_HALF_FOV, addPhoneSighting, clamp } from './space.js';
import { about, add, at, blend, cross, dot, layOver, middle, mix, relative, size, smooth, square, sub, swing, tidy, times, turned, twistBetween, unit } from './body-math.js';
import { BONE, BONES, BONE_TEXELS } from './rig.js';
import { Steady } from './steady.js';

const LEFT = { shoulder: 11, elbow: 13, wrist: 15, little: 17, index: 19, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31, ear: 7 };
const RIGHT = Object.fromEntries(Object.entries(LEFT).map(([k, v]) => [k, v + 1]));
const SIDES = [LEFT, RIGHT];
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const KNUCKLES = [5, 9, 13, 17];
const STEADY_FACE = [10, 109, 338, 151, 9, 8, 168, 6, 33, 133, 362, 263, 127, 356, 234, 454];
const UPRIGHT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

const LOST_AFTER = 1.5;
const HAND_LOST_AFTER = 0.25;
const STALLED_AFTER = 5;
const DEEPEST = 3.4;
// How far from its natural length a limb may be drawn, to stay under the joints the webcam sees.
const SHORTEST = 0.9;
const LONGEST = 1.1;

const spreadXY = (points, weights, sx, sy) => {
  let total = 0;
  let cx = 0;
  let cy = 0;
  points.forEach((p, i) => { total += weights[i]; cx += p[0] * sx * weights[i]; cy += p[1] * sy * weights[i]; });
  cx /= total;
  cy /= total;
  return Math.sqrt(points.reduce((s, p, i) => s + weights[i] * ((p[0] * sx - cx) ** 2 + (p[1] * sy - cy) ** 2), 0) / total);
};

const FRAME_POINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

// How many image widths one real metre covers where the person is standing.
export function widthsPerMetre(pose, world, aspect) {
  const weights = FRAME_POINTS.map((i) => Math.max(0.001, pose[i * 4 + 3] - 0.4));
  const flat = spreadXY(FRAME_POINTS.map((i) => at(pose, i, 4)), weights, 1, 1 / aspect);
  const real = spreadXY(FRAME_POINTS.map((i) => at(world, i)), weights, 1, 1);
  return flat / Math.max(0.05, real);
}

export function handSightings({ width, height, boxes, pose, world, hands, handsWorld }) {
  const aspect = width / height;
  const spot = (x, y) => ({ x: 1 - 2 * x, y: 1 - 2 * y, aspect });
  const sightings = [];
  if (pose) {
    const bodyDistance = 1 / (2 * TAN_HALF_FOV * widthsPerMetre(pose, world, aspect));
    SIDES.forEach((s, side) => {
      const marks = hands[side];
      if (!marks && pose[s.wrist * 4 + 3] < 0.5) return;
      const centre = marks
        ? [0, 5, 9, 13, 17].reduce((sum, k) => add(sum, at(marks, k), 0.2), [0, 0, 0])
        : at(pose, s.wrist, 4);
      const even = new Array(21).fill(1);
      const d = marks
        ? spreadXY(even.map((_, i) => at(handsWorld[side], i)), even, 1, 1)
          / (2 * TAN_HALF_FOV * Math.max(0.004, spreadXY(even.map((_, i) => at(marks, i)), even, 1, 1 / aspect)))
        : bodyDistance;
      if (centre[0] < 0 || centre[0] > 1 || centre[1] < 0 || centre[1] > 1) return;
      sightings.push({ ...spot(centre[0], centre[1]), d: clamp(d, 0.15, 6), phoneLike: 0, side });
    });
  }
  for (const [x, y, length] of boxes) addPhoneSighting(sightings, { ...spot(x, y), d: PHONE_LENGTH / (2 * TAN_HALF_FOV * length) });
  return sightings;
}

const palmFrame = (points, side) => {
  const along = unit(sub(middle(KNUCKLES.map((i) => points[i])), points[0]));
  const toThumb = square(sub(points[5], points[17]), along);
  const normal = side ? cross(along, toThumb) : cross(toThumb, along);
  return [toThumb, along, normal];
};
const palmLength = (points) => Math.max(...KNUCKLES.map((i) => size(sub(points[i], points[0]))));

// The body mesh at rest, measured the same way as the person the webcam sees.
export function measureRest({ rest, face }) {
  const hands = [0, 1].map((side) => {
    const points = [rest.wrist[side], ...rest.fingers[side].flat()];
    return { points, frame: palmFrame(points, side), palm: palmLength(points) };
  });
  const ears = mix(face[234], face[454], 0.5);
  const front = unit(sub(face[4], ears));
  return {
    ...rest, hands, ears, face,
    shoulders: mix(rest.shoulder[0], rest.shoulder[1], 0.5), hips: mix(rest.hip[0], rest.hip[1], 0.5),
    headFrame: [[1, 0, 0], cross(front, [1, 0, 0]), front],
  };
}

export class Figure {
  constructor(body) {
    this.rest = measureRest(body);
    this.bones = new Float32Array(BONES.length * BONE_TEXELS * 4);
    this.tints = [null, null];
    this.buds = null;
    this.chest = [0, 0, 0];
    this.joints = [];
    this.asSeen = [];
    this.palms = [0, 1].map(() => ({
      at: [0, 0, 0], asSeen: [0, 0, 0], wrist: [0, 0, 0], tip: [0, 0, 0], out: [0, 0, 1], along: [0, 1, 0], aim: [0, 1, 0],
      straight: [0, 0, 0, 0, 0], size: 0.1, closed: 0, shown: 0, sure: 0,
    }));
    this.feet = [0, 1].map(() => ({ at: [0, 0, 0], sure: 0 }));
    this.head = { at: [0, 0, 0], size: 0.1, sure: 0 };
    this.metre = 1;
    this.energy = 0;
    this.faceShown = 0;
    this.faceFits = 0;
    this.seen = -Infinity;
    this.looked = 0;
    this.clock = 0;
    this.shoulders = 0.36;
    this.hips = 0.22;
    this.twists = {};
    this.leans = {};
    this.pose = new Steady(33 * 4, { calm: 1.6, quick: 28, moving: 0.12, spring: 60, foresee: 0.6, carry: 0.4 });
    this.world = new Steady(33 * 3, { calm: 0.8, quick: 4, moving: 0.4, spring: 28 });
    this.face = { raw: new Steady(478 * 3, { calm: 1.6, quick: 28, moving: 0.12, spring: 60, foresee: 0.6, carry: 0.4 }), seen: -Infinity };
    this.hands = [0, 1].map(() => ({
      raw: new Steady(21 * 3, { calm: 1.7, quick: 26, moving: 0.12, spring: 60, foresee: 0.6, carry: 0.4 }), seen: -Infinity, shown: 0, offsets: null, palm: 0,
    }));
  }

  get visible() { return this.looked - this.seen < LOST_AFTER && this.clock - this.looked < STALLED_AFTER; }

  leave() { this.seen = -Infinity; }

  get legs() { return Math.max(this.pose.now[25 * 4 + 3], this.pose.now[26 * 4 + 3]); }

  observe(body, now) {
    this.looked = now;
    if (!body.pose || Math.max(body.pose[11 * 4 + 3], body.pose[12 * 4 + 3]) < 0.25) return;
    const fresh = now - this.seen > LOST_AFTER;
    const dt = clamp(now - this.seen, 0.005, 0.2);
    if (fresh) { this.twists = {}; this.leans = {}; }
    if (fresh) for (const s of [this.pose, this.world, this.face.raw, ...this.hands.map((h) => h.raw)]) s.empty = true;
    this.aspect = body.width / body.height;
    this.pose.follow(body.pose, dt, 4);
    this.world.follow(body.world, dt);
    const reach = widthsPerMetre(this.pose.value, this.world.value, this.aspect);
    this.widths = fresh ? reach : this.widths + (reach - this.widths) * (1 - Math.exp(-dt * 5));
    const wide = (a, b) => size(sub(at(body.world, a), at(body.world, b)));
    const settle = fresh ? 1 : 1 - Math.exp(-dt * 1.2);
    this.shoulders += (clamp(wide(11, 12), 0.26, 0.48) - this.shoulders) * settle;
    this.hips += (clamp(wide(23, 24), 0.16, 0.34) - this.hips) * settle;
    if (body.face) {
      if (now - this.face.seen > HAND_LOST_AFTER) this.face.raw.empty = true;
      this.face.raw.follow(body.face, dt);
      this.face.seen = now;
    }
    body.hands.forEach((marks, side) => {
      const hand = this.hands[side];
      if (!marks || !this.#belongs(marks, side)) return;
      if (now - hand.seen > HAND_LOST_AFTER) hand.raw.empty = true;
      hand.raw.follow(marks, dt);
      hand.seen = now;
    });
    this.seen = now;
  }

  // The model sometimes reports the other hand, or a hand-shaped blur, for a hand it cannot see.
  #belongs(marks, side) {
    const wrist = at(this.pose.value, SIDES[side].wrist, 4);
    const other = at(this.pose.value, SIDES[1 - side].wrist, 4);
    const off = (p) => Math.hypot(marks[0] - p[0], (marks[1] - p[1]) / this.aspect);
    return off(wrist) < 0.16 * this.widths + 0.02 && off(wrist) <= off(other) + 0.01;
  }

  advance(dt, now, view) {
    this.clock = now;
    if (!this.aspect) return;
    const age = now - this.seen;
    this.pose.chase(dt, age, 4);
    this.world.chase(dt, age);
    this.face.raw.chase(dt, age);
    const faceSeen = this.looked - this.face.seen < HAND_LOST_AFTER;
    this.faceShown += ((faceSeen ? 1 : 0) - this.faceShown) * (1 - Math.exp(-dt * 9));
    for (const hand of this.hands) {
      hand.raw.chase(dt, age);
      hand.shown += ((this.looked - hand.seen < HAND_LOST_AFTER ? 1 : 0) - hand.shown) * (1 - Math.exp(-dt * 8));
    }
    this.#build(dt, view);
  }

  #build(dt, view) {
    const { aspect, rest } = this;
    const across = 2 * aspect * view.halfHeight;
    const m = this.widths * across;
    this.metre = m;
    const deep = (z) => DEEPEST * Math.tanh(z / DEEPEST);
    const place = (x, y, z) => {
      const near = (view.cameraZ - z) / view.cameraZ;
      return [(0.5 - x) * across * near, (0.5 - y) * 2 * view.halfHeight * near, z];
    };
    const pose = this.pose.now;
    const world = this.world.now;
    const depth = (world[11 * 3 + 2] + world[12 * 3 + 2]) * 0.35 + (world[23 * 3 + 2] + world[24 * 3 + 2]) * 0.15;
    const J = Array.from({ length: 33 }, (_, i) => place(pose[i * 4], pose[i * 4 + 1], deep((depth - world[i * 3 + 2]) * m)));
    this.joints = J;
    this.asSeen = J.slice();
    const sure = (...ids) => smooth(0.3, 0.62, Math.min(...ids.map((i) => pose[i * 4 + 3])));

    const build = clamp(this.shoulders / (2 * rest.shoulder[1][0]), 0.86, 1.18);
    const thick = m * build;
    const lift = -0.022 * m;
    const shoulderMid = mix(J[11], J[12], 0.5);
    const length = (a, b) => size(sub(b, a)) * thick;
    // Hips out of the picture are only a guess, and a wrong lean folds the chest over the waist.
    const guessed = 1 - sure(23, 24);
    const lean = ((J[23][2] + J[24][2]) / 2 - shoulderMid[2]) * guessed;
    if (guessed) for (const i of [23, 24, 25, 26, 27, 28, 29, 30, 31, 32]) J[i] = [J[i][0], J[i][1], J[i][2] - lean];
    const seenHips = mix(J[23], J[24], 0.5);
    const hipMid = this.#fit('trunk', dt, shoulderMid, seenHips, length(rest.shoulders, rest.hips), view.cameraZ);
    for (const i of [23, 24]) J[i] = add(J[i], sub(hipMid, seenHips));
    const up = unit(sub(shoulderMid, hipMid));
    const level = (a, b) => { const side = square(sub(b, a), up); return [side, up, unit(cross(side, up))]; };
    const chest = level(J[11], J[12]);
    const pelvis = level(J[23], J[24]);
    const tall = (size(sub(shoulderMid, hipMid)) + lift) / (rest.shoulders[1] - rest.hips[1]);
    const wideChest = (this.shoulders * m) / (2 * rest.shoulder[1][0]);
    const wideHips = clamp((this.hips * m) / (2 * rest.hip[1][0]), 0.9 * thick, 1.15 * thick);
    const collar = add(shoulderMid, up, lift);
    const deepTrunk = (thick + wideChest) / 2;
    this.#bone('pelvis', { turn: pelvis, rest: rest.hips, at: hipMid, scale: [wideHips, (tall + thick) / 2, thick] });
    this.#bone('waist', {
      turn: blend(pelvis, chest, 0.5), rest: mix(rest.hips, rest.shoulders, 0.4), at: mix(hipMid, collar, 0.4),
      scale: [(wideHips + wideChest) / 2, tall, thick],
    });
    const onChest = this.#bone('chest', { turn: chest, rest: rest.shoulders, at: collar, scale: [wideChest, tall, deepTrunk] });
    this.chest = add(hipMid, sub(shoulderMid, hipMid), 0.68);

    const nape = onChest(rest.neck);
    const head = this.#head(J, place, across, up, chest, thick, nape);
    const along = sub(rest.skull, rest.neck);
    const throat = sub(head.put(rest.skull), nape);
    const bent = blend(chest, head.turn, 0.5);
    this.#bone('neck', {
      turn: swing(bent, unit(turned(bent, along)), unit(throat)), rest: rest.neck, at: nape,
      along: unit(along), long: size(throat) / size(along), scale: (thick + head.scale) / 2,
    });

    const before = this.palms.map((p) => p.at);
    SIDES.forEach((s, side) => {
      const outward = times(chest[0], side ? 1 : -1);
      const shoulder = add(add(J[s.shoulder], outward, -0.012 * m), up, lift);
      this.#arm(dt, s, side, { J, place, across, m, thick, chest, onChest, shoulder, length, cameraZ: view.cameraZ, sure });
      const hip = add(J[s.hip], pelvis[0], (side ? 1 : -1) * 0.01 * m);
      this.#leg(dt, s, side, { J, m, thick, pelvis, hip, length, cameraZ: view.cameraZ, sure });
      this.#bone(`bud${side}`, { turn: head.turn, rest: rest.ears, at: head.put(rest.ears), scale: head.scale, fade: this.buds ? 1 : 0 });
      this.#tint(`bud${side}`, this.buds, 1.6);
    });
    const pace = Math.max(...this.palms.map((p, i) => size(sub(p.at, before[i])) / (dt * m)));
    this.energy += (clamp(pace / 4, 0, 1) - this.energy) * (1 - Math.exp(-dt * 6));
  }

  // Keeps a limb at its natural length without moving it on screen: a short one leans toward or away from the viewer.
  #fit(name, dt, from, to, natural, cameraZ) {
    const off = sub(to, from);
    const before = this.leans[name];
    const side = before === undefined || Math.abs(off[2]) > 0.12 * natural ? (off[2] < 0 ? -1 : 1) : Math.sign(before) || 1;
    const lean = this.leans[name] = before === undefined ? side : before + (side - before) * (1 - Math.exp(-dt * 16));
    const long = size(off);
    const goal = clamp(long, SHORTEST * natural, LONGEST * natural);
    if (Math.abs(goal - long) < 1e-6) return to;
    let end = to;
    for (let pass = 0; pass < 3; pass++) {
      const flat = Math.hypot(end[0] - from[0], end[1] - from[1]);
      const z = from[2] + lean * Math.sqrt(Math.max(0, goal * goal - flat * flat));
      const k = (cameraZ - z) / (cameraZ - to[2]);
      end = [to[0] * k, to[1] * k, z];
    }
    const way = sub(end, from);
    return add(from, way, clamp(size(way), SHORTEST * natural, LONGEST * natural) / Math.max(1e-6, size(way)));
  }

  // Bends a limb of two known lengths so that it ends at a point, with its middle joint toward one side.
  #bend(from, to, upper, lower, toward) {
    const way = unit(sub(to, from), [0, -1, 0]);
    const far = clamp(size(sub(to, from)), Math.abs(upper - lower) + 0.02 * upper, (upper + lower) * 0.998);
    const along = (upper * upper - lower * lower + far * far) / (2 * far);
    const out = Math.sqrt(Math.max(0, upper * upper - along * along));
    return add(add(from, way, along), square(toward, way), out);
  }

  #head(J, place, across, bodyUp, chest, thick, nape) {
    const { rest } = this;
    const fade = smooth(0.3, 0.62, this.pose.now[3]);
    const ears = mix(J[7], J[8], 0.5);
    const side = unit(sub(J[8], J[7]), chest[0]);
    const front = square(sub(J[0], ears), side);
    const upright = cross(front, side);
    const way = dot(upright, bodyUp) < 0 ? -1 : 1;
    const guess = relative([times(side, way), times(upright, way), front], rest.headFrame);
    this.faceFits = 0;
    let head = { turn: tidy(guess), scale: thick, rest: rest.ears, at: ears };
    if (this.faceShown > 0.02) {
      const face = this.face.raw.now;
      const level = (face[234 * 3 + 2] + face[454 * 3 + 2]) / 2;
      const marks = STEADY_FACE.map((i) => place(face[i * 3], face[i * 3 + 1], ears[2] - (face[i * 3 + 2] - level) * across * 0.85));
      const seen = layOver(STEADY_FACE.map((i) => rest.face[i]), marks);
      if (seen) {
        const onSeen = add(seen.at, turned(seen.turn, sub(rest.ears, seen.rest)), seen.scale);
        // The face model runs behind the body model after a sudden move; the head must stay on the neck.
        const strayed = size(sub(onSeen, ears)) / this.metre;
        const k = smooth(0, 1, this.faceShown) * (1 - smooth(0.1, 0.2, strayed));
        this.faceFits = k;
        head = { turn: blend(head.turn, seen.turn, k), scale: head.scale + (seen.scale - head.scale) * k, rest: rest.ears, at: mix(head.at, onSeen, k) };
      }
    }
    // A head slightly smaller than life makes the body read as taller and stronger.
    head.scale = clamp(head.scale, 0.88 * thick, 1.16 * thick) * 0.94;
    const skull = add(head.at, turned(head.turn, sub(rest.skull, head.rest)), head.scale);
    const throat = sub(skull, nape);
    const natural = size(sub(rest.skull, rest.neck)) * thick;
    const neck = clamp(size(throat), 0.85 * natural, 1.2 * natural);
    head.at = add(head.at, unit(throat, chest[1]), neck - size(throat));
    const put = this.#bone('head', head);
    this.head = { at: put(mix(rest.ears, [0, rest.top, rest.ears[2]], 0.2)), size: 0.1 * head.scale, sure: fade };
    return { ...head, put };
  }

  #arm(dt, s, side, { J, place, across, m, thick, chest, onChest, shoulder, length, cameraZ, sure }) {
    const { rest } = this;
    const outward = times(chest[0], side ? 1 : -1);
    const [upperLength, lowerLength] = [length(rest.shoulder[side], rest.elbow[side]), length(rest.elbow[side], rest.wrist[side])];
    const seen = this.hands[side];
    const known = Math.max(sure(s.wrist), smooth(0, 1, seen.shown));
    const hanging = add(add(add(shoulder, chest[1], -0.96 * (upperLength + lowerLength)), outward, 0.12 * m), chest[2], 0.1 * m);
    const wristSeen = this.#wristSeen(side, J, place, across);
    const target = mix(hanging, wristSeen, known);
    const guess = this.#bend(shoulder, target, upperLength, lowerLength, add(add(times(chest[1], -1), outward, 0.45), chest[2], -0.3));
    const elbow = this.#fit(`upperArm${side}`, dt, shoulder, mix(guess, J[s.elbow], sure(s.elbow)), upperLength, cameraZ);
    const wrist = this.#fit(`forearm${side}`, dt, elbow, target, lowerLength, cameraZ);
    J[s.elbow] = elbow;
    J[s.wrist] = wrist;
    const hand = this.#hand(side, J, { place, across, m, thick, wrist, forearm: sub(wrist, elbow), front: chest[2], known });
    // Gestures are judged by where the webcam saw the hand, before the arm was fitted to the body.
    this.palms[side].asSeen = add(this.palms[side].at, sub(wristSeen, wrist));
    const span = (a, b) => ({ along: unit(sub(b, a)), length: size(sub(b, a)) });
    const collarRest = span(rest.collar[side], rest.shoulder[side]);
    const upperRest = span(rest.shoulder[side], rest.elbow[side]);
    const lowerRest = span(rest.elbow[side], rest.wrist[side]);
    const root = onChest(rest.collar[side]);
    const collar = span(root, shoulder);
    const upper = span(shoulder, elbow);
    const lower = span(elbow, wrist);

    this.#bone(`shoulder${side}`, {
      turn: swing(chest, turned(chest, collarRest.along), collar.along), rest: rest.collar[side], at: root,
      along: collarRest.along, long: collar.length / collarRest.length, scale: thick,
    });

    const hang = swing(chest, turned(chest, upperRest.along), upper.along);
    const crease = square(lowerRest.along, upperRest.along);
    const bend = size(cross(upper.along, lower.along));
    const roll = this.#twist(`elbow${side}`, dt, twistBetween(turned(hang, crease), lower.along, upper.along), smooth(0.15, 0.5, bend));
    const upperArm = { rest: rest.shoulder[side], at: shoulder, along: upperRest.along, long: upper.length / upperRest.length, scale: thick };
    this.#bone(`upperArm${side}`, { ...upperArm, turn: about(hang, upper.along, roll * 0.45) });
    const rolled = about(hang, upper.along, roll);
    this.#bone(`lowerUpperArm${side}`, { ...upperArm, turn: rolled });

    const straight = swing(rolled, turned(rolled, lowerRest.along), lower.along);
    const palm = tidy(relative(hand.frame, rest.hands[side].frame));
    const thumb = rest.hands[side].frame[0];
    const spin = this.#twist(`wrist${side}`, dt, twistBetween(turned(straight, thumb), turned(palm, thumb), lower.along), 1);
    const forearm = { rest: rest.elbow[side], at: elbow, along: lowerRest.along, long: lower.length / lowerRest.length, scale: thick };
    this.#bone(`forearm${side}`, { ...forearm, turn: about(straight, lower.along, spin * 0.25) });
    this.#bone(`lowerForearm${side}`, { ...forearm, turn: about(straight, lower.along, spin * 0.75), scale: (thick + hand.scale) / 2 });
    this.#drawHand(side, hand, palm);
    this.#tint(`lowerForearm${side}`, this.tints[side], 0.7);
    this.#tint(`forearm${side}`, this.tints[side], 0.3);
  }

  #wristSeen(side, J, place, across) {
    const hand = this.hands[side];
    const wrist = J[SIDES[side].wrist];
    if (hand.shown > 0.02) {
      const marks = hand.raw.now;
      const real = Array.from({ length: 21 }, (_, i) => place(marks[i * 3], marks[i * 3 + 1], wrist[2] - marks[i * 3 + 2] * across));
      hand.anchor = sub(real[0], wrist);
      hand.offsets = real.map((p) => sub(p, real[0]));
    }
    return hand.offsets ? add(wrist, hand.anchor, smooth(0, 1, hand.shown)) : wrist;
  }

  #hand(side, J, { m, thick, wrist, forearm, front, known }) {
    const s = SIDES[side];
    const hand = this.hands[side];
    const still = this.rest.hands[side];
    const knuckle = mix(J[s.little], J[s.index], 0.5);
    const along = unit(add(times(unit(sub(knuckle, wrist), unit(forearm)), known), unit(forearm), 1.35 - known));
    const toThumb = square(mix(front, unit(sub(J[s.index], J[s.little])), known), along);
    const loose = relative([toThumb, along, side ? cross(along, toThumb) : cross(toThumb, along)], still.frame);
    const relaxed = still.points.map((p) => times(turned(loose, sub(p, still.points[0])), (0.092 * m) / still.palm));

    const k = hand.offsets ? smooth(0, 1, hand.shown) : 0;
    const points = relaxed.map((p, i) => add(wrist, k ? mix(p, hand.offsets[i], k) : p));
    const span = palmLength(points);
    hand.palm = hand.palm ? hand.palm + (span - hand.palm) * 0.12 : span;
    const reach = [8, 12, 16, 20].reduce((sum, i) => sum + size(sub(points[i], points[0])) / 4, 0) / hand.palm;
    const frame = palmFrame(points, side);
    const straight = FINGERS.map((ids) => {
      const joints = ids.map((i) => points[i]);
      const walked = joints.slice(1).reduce((sum, p, i) => sum + size(sub(p, joints[i])), 0);
      return smooth(0.62, 0.9, size(sub(joints[3], joints[0])) / Math.max(1e-6, walked));
    });
    this.palms[side] = {
      at: add(mix(points[0], points[9], 0.8), frame[2], 0.3 * hand.palm), size: hand.palm, shown: hand.shown,
      wrist: points[0], tip: points[8], out: frame[2], along: frame[1], aim: unit(sub(points[8], points[5]), frame[1]), straight,
      closed: hand.shown * smooth(1.6, 1.2, reach) * (1 - smooth(0.5, 0.8, straight[1])), sure: smooth(0.3, 0.62, this.pose.now[s.wrist * 4 + 3]),
    };
    return { points, frame, scale: clamp(hand.palm / still.palm, 0.85 * thick, 1.3 * thick) };
  }

  #drawHand(side, { points, scale }, palm) {
    const still = this.rest.hands[side].points;
    const onPalm = this.#bone(`palm${side}`, { turn: palm, rest: still[0], at: points[0], scale });
    this.#tint(`palm${side}`, this.tints[side], 1);
    FINGERS.forEach((ids, f) => {
      let turn = palm;
      let spot = onPalm(still[ids[0]]);
      for (const bone of [0, 1, 2]) {
        const [i, j] = [ids[bone], ids[bone + 1]];
        const restWay = sub(still[j], still[i]);
        const way = sub(points[j], points[i]);
        const restAlong = unit(restWay);
        turn = swing(turn, turned(turn, restAlong), unit(way, turned(turn, restAlong)));
        const long = clamp(size(way) / size(restWay), 0.9 * scale, 1.1 * scale);
        this.#bone(`finger${side}${f}${bone}`, { turn, rest: still[i], at: spot, along: restAlong, long, scale });
        spot = add(spot, turned(turn, restAlong), long * size(restWay));
        this.#tint(`finger${side}${f}${bone}`, this.tints[side], 1);
      }
      if (f === 1) this.palms[side].tip = spot;
    });
  }

  #leg(dt, s, side, { J, m, thick, pelvis, hip, length, cameraZ, sure }) {
    const { rest } = this;
    const [thighLength, calfLength] = [length(rest.hip[side], rest.knee[side]), length(rest.knee[side], rest.ankle[side])];
    const [reach, sole] = [sure(s.knee, s.ankle), sure(s.heel, s.toe)];
    const standing = (from, long) => add(add(from, [0, -1, 0], long), pelvis[0], (side ? 1 : -1) * 0.06 * long);
    const knee = this.#fit(`thigh${side}`, dt, hip, mix(standing(hip, thighLength), J[s.knee], sure(s.hip, s.knee)), thighLength, cameraZ);
    const ankle = this.#fit(`calf${side}`, dt, knee, mix(standing(knee, calfLength), J[s.ankle], reach), calfLength, cameraZ);
    J[s.knee] = knee;
    J[s.ankle] = ankle;
    const thighRest = sub(rest.knee[side], rest.hip[side]);
    const calfRest = sub(rest.ankle[side], rest.knee[side]);
    const thigh = sub(knee, hip);
    const calf = sub(ankle, knee);
    const along = unit(thigh);
    const hang = swing(pelvis, turned(pelvis, unit(thighRest)), along);
    const toes = sub(J[s.toe], J[s.heel]);
    const pointing = unit(mix(pelvis[2], size(toes) > 0.05 * m ? unit(toes) : pelvis[2], sole), pelvis[2]);
    const bend = size(cross(along, unit(calf)));
    const ahead = mix(pointing, times(unit(calf), -1), smooth(0.2, 0.6, bend));
    const roll = this.#twist(`knee${side}`, dt, twistBetween(hang[2], ahead, along), size(cross(ahead, along)) > 0.2 ? 1 : 0);
    const upper = { rest: rest.hip[side], at: hip, along: unit(thighRest), long: size(thigh) / size(thighRest), scale: thick };
    const rolled = about(hang, along, roll);
    this.#bone(`thigh${side}`, { ...upper, turn: about(hang, along, roll * 0.5) });
    this.#bone(`lowerThigh${side}`, { ...upper, turn: rolled });
    const shin = swing(rolled, turned(rolled, unit(calfRest)), unit(calf));
    this.#bone(`calf${side}`, { turn: shin, rest: rest.knee[side], at: knee, along: unit(calfRest), long: size(calf) / size(calfRest), scale: thick });
    const toeRest = sub(rest.toe[side], rest.ankle[side]);
    const flat = unit([toeRest[0], 0, toeRest[2]]);
    const level = mix(turned(shin, flat), pointing, sole);
    const foot = this.#bone(`foot${side}`, { turn: swing(shin, turned(shin, flat), unit(level)), rest: rest.ankle[side], at: ankle, scale: thick });
    const under = [[0, 0.02], [0, 0.17]].map(([x, z]) => foot([rest.ankle[side][0] + x, rest.sole, rest.ankle[side][2] + z]));
    this.feet[side] = { at: under[0][1] < under[1][1] ? under[0] : under[1], middle: mix(under[0], under[1], 0.5), sure: reach * sole };
  }

  // Follows an angle the short way round, without spinning back when it crosses half a turn.
  #twist(name, dt, goal, trust) {
    const now = this.twists[name];
    if (now === undefined) return (this.twists[name] = goal * trust);
    const gap = Math.atan2(Math.sin(goal - now), Math.cos(goal - now));
    const next = now + gap * trust * (1 - Math.exp(-dt * 14));
    return (this.twists[name] = clamp(next, -2.9, 2.9));
  }

  #bone(name, { turn, rest, at: spot, along, long, scale, fade = 1 }) {
    const scales = Array.isArray(scale) ? scale : [scale, scale, scale];
    const columns = UPRIGHT.map((axis, i) => {
      const stretched = along ? add(times(axis, scale), along, (long - scale) * along[i]) : times(axis, scales[i]);
      return turned(turn, stretched);
    });
    const shift = sub(spot, turned(columns, rest));
    const start = BONE[name] * BONE_TEXELS * 4;
    for (let row = 0; row < 3; row++) this.bones.set([columns[0][row], columns[1][row], columns[2][row], shift[row]], start + row * 4);
    this.bones[start + 16] = fade;
    return (p) => add(turned(columns, p), shift);
  }

  #tint(name, rgb, amount) {
    this.bones.set(rgb ? [...rgb, amount] : [0, 0, 0, 0], (BONE[name] * BONE_TEXELS + 3) * 4);
  }
}
