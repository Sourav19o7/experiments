import { add, cross, mix, smooth, square, sub, times, unit } from './public/body-math.js';

// Made-up webcam readings of a person performing each power. Positions are in metres as the viewer sees them: x right, y up, z toward the viewer.
const ASPECT = 16 / 9;
const JOINTS = {
  0: [0, 0.62, 0.12], 7: [-0.07, 0.63, 0], 8: [0.07, 0.63, 0], 11: [-0.18, 0.48, 0], 12: [0.18, 0.48, 0],
  23: [-0.11, 0, 0], 24: [0.11, 0, 0], 25: [-0.12, -0.42, 0], 26: [0.12, -0.42, 0], 27: [-0.12, -0.82, -0.02], 28: [0.12, -0.82, -0.02],
  29: [-0.12, -0.87, -0.05], 30: [0.12, -0.87, -0.05], 31: [-0.13, -0.88, 0.15], 32: [0.13, -0.88, 0.15],
};
const OPEN = [0.1, 0, 0, 0, 0];
const FIST = [0.9, 1, 1, 1, 1];
const POINT = [0.8, 0, 1, 1, 1];
const TWO = [0.9, 0, 0, 1, 1];
const REST = (side) => ({ wrist: [side ? 0.27 : -0.27, -0.04, 0.02], along: [0, -1, 0.1], out: [side ? -1 : 1, 0, 0], curl: [0.3, 0.35, 0.35, 0.35, 0.35] });

function handMarks(side, { wrist, along, out, curl }) {
  const up = unit(along);
  const palm = square(out, up);
  const toThumb = side ? cross(palm, up) : cross(up, palm);
  const spot = (across, length) => add(add(wrist, toThumb, across), up, length);
  const bases = [spot(0.028, 0.02), spot(0.03, 0.092), spot(0.008, 0.095), spot(-0.014, 0.09), spot(-0.034, 0.082)];
  const lengths = [[0.042, 0.032, 0.026], [0.042, 0.025, 0.021], [0.046, 0.029, 0.022], [0.042, 0.027, 0.021], [0.033, 0.02, 0.018]];
  const marks = [wrist];
  bases.forEach((base, f) => {
    let way = f ? up : unit(add(up, toThumb, 0.9));
    let fold = square(f ? palm : add(palm, toThumb, -1), way);
    let p = base;
    marks.push(p);
    lengths[f].forEach((length, i) => {
      const bend = curl[f] * (f ? [1.35, 1.75, 1.1][i] : [0.5, 0.7, 0.7][i]);
      const [c, n] = [Math.cos(bend), Math.sin(bend)];
      [way, fold] = [add(times(way, c), fold, n), add(times(fold, c), way, -n)];
      p = add(p, way, length);
      marks.push(p);
    });
  });
  return marks;
}

export function reading([left = REST(0), right = REST(1)], { x = 0.5, y = 0.5, metre = 0.24, noise = 0, handsSeen = [true, true] } = {}) {
  const joints = { ...JOINTS };
  const hands = [left, right].map((h, side) => handMarks(side, h));
  hands.forEach((marks, side) => {
    const shoulder = JOINTS[11 + side];
    const reach = sub(marks[0], shoulder);
    const slack = Math.sqrt(Math.max(0, 0.27 ** 2 - (Math.hypot(...reach) / 2) ** 2));
    joints[13 + side] = add(mix(shoulder, marks[0], 0.5), square([side ? 0.5 : -0.5, -1, -0.2], unit(reach)), slack);
    joints[15 + side] = marks[0];
    joints[17 + side] = marks[17];
    joints[19 + side] = marks[5];
    joints[21 + side] = marks[2];
  });
  const shake = () => (Math.random() - 0.5) * 2 * noise;
  const onImage = (p, depth) => [x - p[0] * metre + shake(), y - p[1] * metre * ASPECT + shake(), -(p[2] - depth) * metre + shake() * 2];
  const pose = new Float32Array(33 * 4);
  const world = new Float32Array(33 * 3);
  for (let i = 0; i < 33; i++) {
    const p = joints[i] ?? joints[0];
    world.set(times(p, -1), i * 3);
    pose.set([...onImage(p, 0), 1], i * 4);
  }
  const seen = hands.map((marks, side) => (handsSeen[side] ? new Float32Array(marks.flatMap((p) => onImage(p, marks[0][2]))) : null));
  const handsWorld = hands.map((marks) => new Float32Array(marks.flatMap((p) => times(sub(p, marks[0]), -1))));
  return { width: 1280, height: 720, boxes: [], pose, world, face: null, hands: seen, handsWorld };
}

const pose = (wrist, along, out, curl) => ({ wrist, along, out, curl });
const between = (a, b, t) => ({ wrist: mix(a.wrist, b.wrist, t), along: mix(a.along, b.along, t), out: mix(a.out, b.out, t), curl: a.curl.map((c, i) => c + (b.curl[i] - c) * t) });
const move = (a, b, from, to) => (t) => between(a, b, smooth(from, to, t));

const aiming = pose([0.46, 0.5, 0.18], [0.78, 0.5, 0.1], [-0.4, 0.5, -0.6], POINT);
const palmUp = pose([-0.34, 0.2, 0.28], [-0.25, 0.12, 0.8], [0, 1, 0], OPEN);
const cupped = (side, gap) => pose([(side ? 1 : -1) * gap, 0.22, 0.3], [0, 0.75, 0.5], [side ? -1 : 1, 0, 0], OPEN);
const facing = (z) => pose([0.2, 0.34, z], [0, 1, 0.05], [0, 0, 1], OPEN);
const raisedFist = pose([0.3, 0.82, 0.05], [0, 1, 0], [-0.3, 0, 1], FIST);
const struck = pose([0.3, 0.12, 0.3], [0.1, -0.6, 0.6], [0, -1, 0], FIST);

export const ACTS = {
  laser: (t) => [undefined, move(REST(1), aiming, 0.2, 0.7)(t)],
  fire: (t) => [move(REST(0), palmUp, 0.2, 0.8)(t), undefined],
  ball: (t) => [0, 1].map((side) => (t < 2.4 ? move(REST(side), cupped(side, 0.13), 0.2, 0.8)(t) : move(cupped(side, 0.13), cupped(side, 0.6), 2.4, 2.75)(t))),
  push: (t) => [undefined, t < 1.2 ? move(REST(1), facing(0.12), 0.2, 0.8)(t) : move(facing(0.12), facing(0.46), 1.2, 1.42)(t)],
  shield: (t) => [0, 1].map((side) => move(REST(side), pose([side ? -0.1 : 0.1, 0.38, 0.24 + side * 0.05], [side ? -0.6 : 0.6, 0.8, 0], [0, 0, -1], FIST), 0.2, 0.8)(t)),
  lightning: (t) => [undefined, t < 2.2 ? move({ ...REST(1), curl: FIST }, raisedFist, 0.2, 0.9)(t) : move(raisedFist, struck, 2.2, 2.45)(t)],
  slow: (t) => [move(REST(0), pose([-0.28, 0.42, 0.15], [0, 1, 0], [0, 0, 1], TWO), 0.2, 0.8)(t), undefined],
};
