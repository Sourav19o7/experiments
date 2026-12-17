import assert from 'node:assert/strict';
import test from 'node:test';
import { Footing, GROUND, heightAt, landSpot } from './public/land.js';
import { LOOKS, Moons } from './public/moons.js';

const DT = 1 / 60;
const world = { ground: () => GROUND, centre: [0, 0.2, 0], reach: 2.4, cameraZ: 8.2 };
const run = (moons, seconds, more = () => ({})) => {
  const events = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...moons.step(DT, { ...world, ...more(i * DT) }));
  return events;
};
const hand = (at, closed) => ({ key: 'hand0', at, closed });
const fist = (from, to, travel = () => from) => (t) => ({ hands: [hand(travel(t), t < from ? 0 : t < to ? 1 : 0)] });

test('left alone, the moons stay near their places and off the ground', () => {
  const moons = new Moons();
  run(moons, 20);
  moons.list.forEach((m, i) => {
    assert.ok(Math.hypot(...m.p.map((c, k) => c - world.centre[k] - LOOKS[i].home[k] * 2.4)) < 0.7, `moon ${i}`);
  });
});

test('a swung arm knocks a moon the way it swings, even when the depth guess is off by a metre', () => {
  const moons = new Moons();
  run(moons, 1);
  const moon = moons.list[1];
  const start = [...moon.p];
  const events = run(moons, 0.5, (t) => {
    const x = start[0] - 1.5 + t * 6;
    return { limbs: [{ name: 'arm', a: [x, start[1] - 0.4, start[2] + 1.5], b: [x, start[1] + 0.4, start[2] + 1.5], r: 0.15 }] };
  });
  assert.ok(events.some((e) => e.kind === 'hit'));
  assert.ok(moon.p[0] > start[0] + 0.5 && moon.v[0] > 1, `${moon.p[0]} ${moon.v[0]}`);
});

test('closing a hand pulls the nearest moon in, and it follows the fist', () => {
  const moons = new Moons();
  const travel = (t) => [-1.2 + Math.min(t, 2) * 0.8, 0.4, 0.5];
  run(moons, 3, fist(0.3, 9, travel));
  const held = moons.list.filter((m) => m.held);
  assert.equal(held.length, 1);
  assert.ok(Math.hypot(...held[0].p.map((c, k) => c - travel(3)[k])) < 0.4);
});

test('a hand that was already closed does not grab', () => {
  const moons = new Moons();
  run(moons, 2, () => ({ hands: [hand([-1.2, 0.4, 0.5], 1)] }));
  assert.equal(moons.list.filter((m) => m.held).length, 0);
});

test('a blurred hand flickering between open and closed grabs nothing', () => {
  const moons = new Moons();
  const at = [...moons.list[2].p];
  const grabs = [];
  for (let i = 0; i < 180; i++) grabs.push(...moons.step(1 / 60, { hands: [hand(at, Math.floor(i / 4) % 2)], ground: () => -50, centre: [0, 0.2, 0], reach: 2.4, cameraZ: 8.2 }).filter((e) => e.kind === 'grab'));
  assert.equal(grabs.length, 0);
});

test('opening the hand while moving throws the moon, which comes home later', () => {
  const moons = new Moons();
  const travel = (t) => [-2 + Math.max(0, t - 1) * 5, 0.6, 0];
  run(moons, 1.4, fist(0.2, 1.35, travel));
  const thrown = moons.list.reduce((a, b) => (a.v[0] > b.v[0] ? a : b));
  assert.ok(thrown.v[0] > 3, `${thrown.v[0]}`);
  run(moons, 15);
  assert.ok(Math.abs(thrown.p[0] - thrown.home[0] * 2.4) < 0.8);
});

test('dropped moons bounce on the land and say where', () => {
  const moons = new Moons();
  moons.list[0].free = 0;
  moons.list[0].v = [0, -6, 0];
  const events = run(moons, 2);
  assert.ok(events.some((e) => e.kind === 'land'));
  assert.ok(moons.list.every((m) => m.p[1] >= GROUND + m.r - 1e-6 && m.p.every(Number.isFinite)));
});

const standing = (height) => [0, 1].map((i) => ({ at: [i, height, 0], middle: [i, height, 0], sure: 1 }));

test('the ground settles under the feet, a jump leaves it, and landing is felt', () => {
  const footing = new Footing();
  for (let i = 0; i < 180; i++) footing.step(DT, standing(-2.2), 3);
  assert.ok(Math.abs(footing.level + 2.2) < 0.05, `${footing.level}`);
  const landings = [];
  for (let i = 0; i <= 30; i++) landings.push(...footing.step(DT, standing(-2.2 + 1.2 * Math.sin((i / 30) * Math.PI)), 3));
  assert.ok(footing.level < -2.1);
  assert.equal(landings.length, 2);
});

test('the plain under the figure is flat and the far hills are not', () => {
  for (const [x, z] of [[0, 0], [1.5, 0.5], [-1.5, -0.5]]) assert.ok(Math.abs(heightAt(x, z)) < 0.12);
  const far = Array.from({ length: 60 }, (_, i) => heightAt(...landSpot(i / 60, 0.8)));
  assert.ok(Math.max(...far) - Math.min(...far) > 2.5);
});
