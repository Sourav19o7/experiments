import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Figure, handSightings, widthsPerMetre } from './public/figure.js';
import { BONE, BONE_TEXELS } from './public/rig.js';

const SKIN = JSON.parse(readFileSync(new URL('./public/body.json', import.meta.url)));
const VIEW = { halfHeight: 3, cameraZ: 8.2 };
const METRE = 0.2;
const ASPECT = 16 / 9;

// The person faces the webcam, so their right hand is on the image's left.
const STANDING = {
  0: [0, -0.62, -0.12], 7: [0.07, -0.63, 0], 8: [-0.07, -0.63, 0],
  11: [0.18, -0.48, 0], 12: [-0.18, -0.48, 0], 13: [0.24, -0.2, 0], 14: [-0.24, -0.2, 0], 15: [0.26, 0.05, 0], 16: [-0.26, 0.05, 0],
  17: [0.27, 0.13, 0.02], 18: [-0.27, 0.13, 0.02], 19: [0.26, 0.14, -0.03], 20: [-0.26, 0.14, -0.03],
  23: [0.11, 0, 0], 24: [-0.11, 0, 0], 25: [0.12, 0.42, 0], 26: [-0.12, 0.42, 0], 27: [0.12, 0.82, 0.02], 28: [-0.12, 0.82, 0.02],
  29: [0.12, 0.87, 0.05], 30: [-0.12, 0.87, 0.05], 31: [0.13, 0.88, -0.15], 32: [-0.13, 0.88, -0.15],
};

function body(changes = {}, { x = 0.5, y = 0.45, seen = 1, metre = METRE } = {}) {
  const marks = { ...STANDING, ...changes };
  const pose = new Float32Array(33 * 4);
  const world = new Float32Array(33 * 3);
  for (let i = 0; i < 33; i++) {
    const p = marks[i] ?? marks[0];
    world.set(p, i * 3);
    pose.set([x + p[0] * metre, y + p[1] * metre * ASPECT, p[2] * metre, typeof seen === 'function' ? seen(i) : seen], i * 4);
  }
  return { width: 1280, height: 720, boxes: [], pose, world, face: null, hands: [null, null], handsWorld: [null, null] };
}

function settle(reading, figure = new Figure(SKIN), from = 0) {
  for (let i = 0; i < 90; i++) {
    const now = from + i / 30;
    figure.observe(reading, now);
    figure.advance(1 / 30, now, VIEW);
  }
  return figure;
}

const boneOf = (figure, name) => {
  const d = figure.bones.subarray(BONE[name] * BONE_TEXELS * 4);
  const move = ([x, y, z], w = 1) => [0, 4, 8].map((k) => d[k] * x + d[k + 1] * y + d[k + 2] * z + d[k + 3] * w);
  return { move, fade: d[16] };
};
const gap = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const onScreen = ([x, y, z]) => {
  const near = (VIEW.cameraZ - z) / VIEW.cameraZ;
  return [x / near / VIEW.halfHeight, y / near / VIEW.halfHeight];
};

test('raising the right hand raises the hand on the right of the screen, as in a mirror', () => {
  const figure = settle(body({ 14: [-0.4, -0.6, 0], 16: [-0.45, -0.85, 0], 18: [-0.45, -0.93, 0], 20: [-0.45, -0.94, 0] }));
  const [left, right] = figure.palms.map((p) => p.at);
  assert.ok(right[0] > 0 && left[0] < 0);
  assert.ok(right[1] > figure.chest[1] + 1 && left[1] < figure.chest[1]);
});

test('each joint is drawn exactly where the webcam sees it, even when it reaches forward', () => {
  const reading = body({ 15: [0.2, -0.3, -0.5] });
  const figure = settle(reading);
  const [x, y] = onScreen(boneOf(figure, 'forearm0').move(SKIN.rest.wrist[0]));
  assert.ok(Math.abs(x - (0.5 - reading.pose[15 * 4]) * 2 * ASPECT) < 0.02, `x ${x}`);
  assert.ok(Math.abs(y - (0.5 - reading.pose[15 * 4 + 1]) * 2) < 0.02, `y ${y}`);
});

test('a hand held toward the webcam comes toward the viewer', () => {
  const forward = settle(body({ 13: [0.22, -0.36, -0.25], 15: [0.2, -0.4, -0.5], 17: [0.2, -0.4, -0.58], 19: [0.2, -0.4, -0.58] }));
  assert.ok(forward.palms[0].at[2] > forward.chest[2] + 1);
});

test('walking sideways moves the figure the same way, and stepping closer makes it bigger', () => {
  const left = settle(body({}, { x: 0.8 }));
  const near = settle(body({}, { metre: 0.4 }));
  assert.ok(left.chest[0] < -2);
  assert.ok(Math.abs(near.metre / settle(body()).metre - 2) < 0.05);
});

const LIMBS = [['upperArm', 'shoulder', 'elbow'], ['forearm', 'elbow', 'wrist'], ['thigh', 'hip', 'knee'], ['calf', 'knee', 'ankle']];
const limbLengths = (figure) => LIMBS.flatMap(([name, from, to]) => [0, 1].map((side) => {
  const { move } = boneOf(figure, name + side);
  return [name + side, gap(move(SKIN.rest[from][side]), move(SKIN.rest[to][side])) / figure.metre / gap(SKIN.rest[from][side], SKIN.rest[to][side])];
}));

test('parts the webcam cannot see are still drawn, whole and in a natural place', () => {
  const wild = { 13: [1.4, 0.1, 0.6], 15: [2, -1.5, 0.9], 25: [0.9, -0.3, 0], 27: [-1.4, 0.3, 0] };
  const figure = settle(body(wild, { seen: (i) => (i === 13 || i === 15 || i >= 23 ? 0.05 : 1) }));
  for (const name of Object.keys(BONE).filter((n) => !n.startsWith('bud'))) assert.equal(boneOf(figure, name).fade, 1, name);
  const [elbow, wrist] = [figure.joints[13], figure.joints[15]];
  const shoulder = figure.joints[11];
  assert.ok(elbow[1] < shoulder[1] && wrist[1] < elbow[1] && Math.abs(wrist[0] - shoulder[0]) < 0.25 * figure.metre);
  const [hip, ankle] = [figure.joints[23], figure.joints[27]];
  assert.ok(ankle[1] < hip[1] - 0.6 * figure.metre && Math.abs(ankle[0] - hip[0]) < 0.15 * figure.metre);
});

test('a hand in view with its elbow out of view is joined to the shoulder by a whole arm', () => {
  const figure = settle(body({ 13: [1.2, 0.6, 0], 15: [0.15, -0.5, -0.2], 17: [0.15, -0.58, -0.2], 19: [0.15, -0.59, -0.2] }, { seen: (i) => (i === 13 ? 0.05 : 1) }));
  const reach = boneOf(figure, 'forearm0').move(SKIN.rest.wrist[0]);
  assert.ok(gap(reach, figure.palms[0].wrist) < 0.02 * figure.metre);
  assert.ok(figure.joints[13][1] < figure.joints[11][1]);
  for (const [name, share] of limbLengths(figure)) assert.ok(share > 0.8 && share < 1.25, `${name} ${share}`);
});

test('no reading, however wrong, stretches or squashes a limb, the neck or the fingers', () => {
  const wrong = { 0: [0.5, -1.2, -0.1], 7: [0.57, -1.2, 0], 8: [0.43, -1.2, 0], 13: [0.9, -0.2, 0.4], 15: [1.9, 0.6, -0.7], 14: [-0.2, -0.46, 0], 16: [-0.2, -0.44, 0], 25: [0.12, 0.05, 0], 28: [-0.2, 1.9, 0.5] };
  const figure = settle(body(wrong));
  for (const [name, share] of limbLengths(figure)) assert.ok(share > 0.8 && share < 1.25, `${name} ${share}`);
  const neck = gap(boneOf(figure, 'chest').move(SKIN.rest.neck), boneOf(figure, 'head').move(SKIN.rest.skull)) / figure.metre / gap(SKIN.rest.neck, SKIN.rest.skull);
  assert.ok(neck > 0.7 && neck < 1.35, `neck ${neck}`);
  for (const finger of [0, 1, 2, 3, 4]) {
    const root = SKIN.rest.fingers[0][finger][0];
    assert.ok(gap(boneOf(figure, 'palm0').move(root), boneOf(figure, `finger0${finger}0`).move(root)) < 1e-4 * figure.metre, `finger ${finger}`);
  }
});

test('losing sight of the person for a second does not break the figure up', () => {
  const figure = settle(body());
  figure.observe({ ...body(), pose: null }, 4);
  figure.advance(1 / 60, 4, VIEW);
  assert.equal(figure.visible, true);
});

test('sitting at the desk with the hips out of view keeps the back straight, however the hidden hips are guessed', () => {
  const slumped = { 23: [0.11, -0.08, 0.24], 24: [-0.11, -0.08, 0.24] };
  const lean = (seen) => {
    const { joints } = settle(body(slumped, { seen }));
    return Math.abs(joints[11][2] - joints[23][2]) / METRE;
  };
  assert.ok(lean((i) => (i >= 23 ? 0.05 : 1)) < 0.01);
  assert.ok(lean(1) > 0.5);
});

test('the figure goes away when the person does, and starts afresh somewhere else', () => {
  const figure = settle(body());
  figure.observe({ ...body(), pose: null }, 5);
  figure.advance(1 / 60, 5, VIEW);
  assert.equal(figure.visible, false);
  figure.observe(body({}, { x: 0.2 }), 6);
  figure.advance(1 / 60, 6, VIEW);
  assert.equal(figure.visible, true);
  assert.ok(figure.chest[0] > 2);
});

test('a pause in tracking freezes the figure, and only a long one clears it', () => {
  const figure = settle(body());
  figure.advance(1 / 60, 5, VIEW);
  assert.equal(figure.visible, true);
  figure.advance(1 / 60, 9, VIEW);
  assert.equal(figure.visible, false);
});

test('jitter while standing still is smoothed, and a fast move still arrives within a tenth of a second', () => {
  const figure = settle(body());
  let widest = 0;
  for (let i = 0; i < 60; i++) {
    const now = 3 + i / 30;
    figure.observe(body({}, { x: 0.5 + (i % 2 ? 0.003 : -0.003) }), now);
    figure.advance(1 / 30, now, VIEW);
    widest = Math.max(widest, Math.abs(figure.chest[0]));
  }
  assert.ok(widest < 0.003 * 2 * ASPECT * VIEW.halfHeight * 0.6, `wobble ${widest}`);
  const goal = settle(body({}, { x: 0.3 })).chest[0];
  for (let i = 0; i < 4; i++) {
    figure.observe(body({}, { x: 0.3 }), 5 + i / 30);
    figure.advance(1 / 30, 5 + i / 30, VIEW);
  }
  assert.ok(figure.chest[0] > goal * 0.85, `${figure.chest[0]} of ${goal}`);
});

test('turning around and bad data never produce a broken number', () => {
  const flat = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [i, [0, 0, 0]]));
  const turned = Object.fromEntries(Object.entries(STANDING).map(([i, [x, y, z]]) => [i, [-x, y, -z]]));
  for (const pose of [flat, turned]) assert.ok(settle(body(pose)).bones.every(Number.isFinite));
});

test('hands are offered for phone tracking with their side and a plausible distance', () => {
  const reading = body();
  reading.boxes = [[0.5 - 0.26 * METRE, 0.45 + 0.1 * METRE * ASPECT, 0.15 * METRE]];
  const [left, right] = handSightings(reading);
  assert.equal(left.side, 0);
  assert.ok(left.x < 0 && right.x > 0);
  assert.equal(right.phoneLike, 1);
  assert.equal(left.phoneLike, 0);
  assert.ok(left.d > 3 && left.d < 4.5, `${left.d} m`);
  assert.ok(Math.abs(widthsPerMetre(reading.pose, reading.world, ASPECT) - METRE) < 1e-3);
});

test('neighbouring bones agree where they meet, so the skin never tears', () => {
  const figure = settle(body({ 13: [0.35, -0.6, -0.15], 15: [0.2, -0.8, -0.35], 25: [0.2, 0.2, -0.35], 27: [0.2, 0.6, -0.1] }));
  const { rest } = SKIN;
  const joints = [
    ['upperArm0', 'lowerUpperArm0', rest.elbow[0]], ['lowerUpperArm0', 'forearm0', rest.elbow[0]], ['lowerForearm0', 'palm0', rest.wrist[0]],
    ['shoulder0', 'upperArm0', rest.shoulder[0]], ['lowerThigh0', 'calf0', rest.knee[0]], ['calf0', 'foot0', rest.ankle[0]],
    ['palm0', 'finger010', rest.fingers[0][1][0]], ['finger010', 'finger011', rest.fingers[0][1][1]], ['chest', 'neck', rest.neck], ['neck', 'head', rest.skull],
  ];
  for (const [a, b, at] of joints) assert.ok(gap(boneOf(figure, a).move(at), boneOf(figure, b).move(at)) < 0.02 * figure.metre, `${a} to ${b}`);
});

test('the body is never turned inside out', () => {
  const figure = settle(body({ 13: [0.1, -0.5, -0.25], 15: [-0.1, -0.5, -0.3], 17: [-0.18, -0.5, -0.3], 19: [-0.18, -0.46, -0.3] }));
  for (const name of Object.keys(BONE)) {
    const { move } = boneOf(figure, name);
    const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => move(axis, 0));
    const volume = x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]);
    assert.ok(volume > 0, name);
  }
});

test('a face reading left behind by a sudden move is ignored, so the head stays on the neck', () => {
  const face = new Float32Array(478 * 3);
  SKIN.face.forEach(([x, y, z], i) => face.set([0.5 - x * METRE, 0.45 + (-0.62 - (y - 0.75)) * METRE * ASPECT, -z * METRE], i * 3));
  for (let i = 468; i < 478; i++) face.set(face.subarray(0, 3), i * 3);
  const figure = settle({ ...body(), face });
  assert.ok(figure.faceFits > 0.9, `${figure.faceFits}`);
  for (let i = 0; i < 12; i++) {
    figure.observe({ ...body({}, { y: 0.8 }), face }, 3 + i / 30);
    figure.advance(1 / 30, 3 + i / 30, VIEW);
  }
  assert.ok(figure.faceFits < 0.05);
  assert.ok(figure.head.at[1] - figure.chest[1] < 0.6 * figure.metre && figure.head.at[1] > figure.chest[1]);
});
