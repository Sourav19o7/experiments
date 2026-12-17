import assert from 'node:assert/strict';
import test from 'node:test';
import { aim, calibrate, frameToMetres, laptopDirection, poseInLaptopFrame, rotate, screenPose } from './public/space.js';
import { Matcher, Tracks } from './public/fusion.js';

const near = (actual, expected, slack = 0.02) => actual.forEach((v, i) =>
  assert.ok(Math.abs(v - expected[i]) < slack, `${actual.map((n) => n.toFixed(2))} is not ${expected}`));
const IN_FRONT = [0, 0, 0.6];

for (const [posture, beta, expected] of [
  ['flat on the desk: laptop is past the top edge', 0, [0, 1, 0]],
  ['upright: laptop is behind the phone', 90, [0, 0, -1]],
]) {
  for (const alpha of [0, 77, 250]) {
    test(`${posture} (compass ${alpha})`, () => {
      const pose = screenPose(alpha, beta, 0);
      near(laptopDirection(pose, calibrate(pose), IN_FRONT), expected);
    });
  }
}

test('phone to the right of the laptop points its tether left', () => {
  const pose = screenPose(30, 45, 0);
  const [x] = laptopDirection(pose, calibrate(pose), [0.6, 0, 0.05]);
  assert.ok(x < -0.9);
});

test('turning the phone right swings the laptop to its left', () => {
  const reference = calibrate(screenPose(100, 40, 0));
  const turned = screenPose(70, 40, 0);
  assert.ok(aim(turned, reference).yaw > 0.4);
  assert.ok(laptopDirection(turned, reference, IN_FRONT)[0] < -0.3);
});

test('raising the phone aims up', () => {
  const reference = calibrate(screenPose(0, 30, 0));
  assert.ok(aim(screenPose(0, 60, 0), reference).pitch > 0.4);
});

test('an upright phone facing the user is unrotated in the laptop frame', () => {
  const pose = screenPose(200, 90, 0);
  const q = poseInLaptopFrame(pose, calibrate(pose));
  near(rotate(q, [0, 1, 0]), [0, 1, 0]);
  near(rotate(q, [0, 0, 1]), [0, 0, 1]);
});

test('landscape keeps the laptop behind an upright phone', () => {
  const pose = screenPose(0, 0, -90, 90);
  near(laptopDirection(pose, calibrate(pose), IN_FRONT), [0, 0, -1]);
});

test('leaving the webcam view puts the phone beside the laptop', () => {
  const [x, , z] = frameToMetres(1.35, 0, 0.5);
  assert.ok(x > 0.49 && z < 0.03);
});

const hand = (x, extra = {}) => ({ x, y: -0.2, d: 0.6, aspect: 16 / 9, ...extra });

function simulate({ seconds, phoneMotion, hands }) {
  const tracks = new Tracks();
  const matcher = new Matcher();
  let held;
  for (let t = 0; t < seconds; t += 1 / 30) {
    const list = tracks.update(hands(t), t);
    held = matcher.update(phoneMotion(t), list, 1 / 30);
  }
  return { held, tracks: tracks.list };
}

test('the moving phone is matched to the moving hand, not the still one', () => {
  const { held, tracks } = simulate({
    seconds: 3,
    phoneMotion: () => [{ id: 'a', motion: 2 }],
    hands: (t) => [hand(-0.6), hand(0.4 + 0.2 * Math.sin(t * 5))],
  });
  assert.ok(tracks.find((t) => t.id === held.get('a')).x > 0.1);
});

test('two phones moving at different times go to different hands', () => {
  const left = (t) => t % 2 < 1;
  const { held, tracks } = simulate({
    seconds: 9,
    phoneMotion: (t) => [{ id: 'l', motion: left(t) ? 2 : 0 }, { id: 'r', motion: left(t) ? 0 : 2 }],
    hands: (t) => [
      hand(-0.6 + (left(t) ? 0.15 * Math.sin(t * 2 * Math.PI * 2) : 0)),
      hand(0.6 + (left(t) ? 0 : 0.15 * Math.sin(t * 2 * Math.PI * 2))),
    ],
  });
  assert.ok(tracks.find((t) => t.id === held.get('l')).x < 0);
  assert.ok(tracks.find((t) => t.id === held.get('r')).x > 0);
});

test('a waving empty hand is not matched to a phone lying still', () => {
  const { held } = simulate({
    seconds: 3,
    phoneMotion: () => [{ id: 'a', motion: 0 }],
    hands: (t) => [hand(0.3 * Math.sin(t * 5))],
  });
  assert.equal(held.size, 0);
});

test('a still phone the webcam recognises is matched without moving', () => {
  const { held } = simulate({
    seconds: 2,
    phoneMotion: () => [{ id: 'a', motion: 0 }],
    hands: () => [hand(0.1, { phoneLike: 1 })],
  });
  assert.equal(held.size, 1);
});
