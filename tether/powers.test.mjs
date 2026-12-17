import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Figure } from './public/figure.js';
import { GROUND } from './public/land.js';
import { Moons } from './public/moons.js';
import { POWERS, Powers } from './public/powers.js';
import { ACTS, reading } from './test-poses.mjs';

const SKIN = JSON.parse(readFileSync(new URL('./public/body.json', import.meta.url)));
const VIEW = { halfHeight: 3, cameraZ: 8.2 };

function perform(act, seconds = 3.6, options = {}) {
  const figure = new Figure(SKIN);
  const moons = new Moons();
  const powers = new Powers();
  const events = [];
  const used = {};
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60;
    if (i % 2 === 0) figure.observe(reading(act(t), { metre: 0.21, ...options }), t);
    figure.advance(1 / 60, t, VIEW);
    events.push(...powers.step(1 / 60, figure, moons, GROUND).map((e) => ({ ...e, t })));
    moons.step(1 / 60, { ground: () => GROUND, centre: figure.chest, reach: 2.4, cameraZ: 8.2, pace: 1 - 0.93 * powers.slow });
    for (const id of powers.active) used[id] = (used[id] ?? 0) + 1 / 60;
    options.look?.(t, powers, moons, figure);
  }
  return { used, events, powers, moons, kinds: events.map((e) => e.kind) };
}

for (const id of Object.keys(ACTS)) {
  test(`the movement for ${POWERS[id].name} gives that power and no other, also with shaky tracking`, () => {
    for (const noise of [0, 0.0015]) {
      const { used } = perform(ACTS[id], 3.6, { noise });
      assert.deepEqual(Object.keys(used), [id], JSON.stringify(used));
    }
  });
}

test('standing, waving an open hand and walking do not set anything off', () => {
  const wave = (t) => [undefined, { wrist: [0.36 + 0.1 * Math.sin(t * 9), 0.55, 0.1], along: [0.3 * Math.sin(t * 9), 1, 0], out: [0, 0, 1], curl: [0, 0, 0, 0, 0] }];
  for (const act of [() => [], wave]) assert.deepEqual(perform(act, 5).used, {});
});

test('the laser burns moons apart, and they grow back', () => {
  const { kinds, moons } = perform(ACTS.laser, 4);
  assert.ok(kinds.includes('shatter'), `${kinds}`);
  for (let i = 0; i < 240; i++) moons.step(1 / 60, { ground: () => GROUND, centre: [0, 0, 0], reach: 2.4, cameraZ: 8.2 });
  assert.ok(moons.list.every((m) => m.gone <= 0 && m.grown === 1));
});

test('the energy ball grows in the hands, flies off when they part, and bursts on a moon', () => {
  const sizes = [];
  const { kinds } = perform(ACTS.ball, 4.5, { look: (t, powers) => { if (powers.ball) sizes.push(powers.ball.r); } });
  assert.ok(Math.max(...sizes) > 2 * sizes[0]);
  assert.deepEqual(kinds, ['launch', 'shatter', 'explode']);
});

test('one thrust is one force push, and it sends moons away', () => {
  let pace = 0;
  const { kinds } = perform(ACTS.push, 3, { look: (t, powers, moons) => { pace = Math.max(pace, ...moons.list.map((m) => Math.hypot(...m.v))); } });
  assert.deepEqual(kinds, ['push']);
  assert.ok(pace > 3, `${pace}`);
});

test('no moon gets inside the shield', () => {
  perform(ACTS.shield, 3, {
    look: (t, powers, moons) => {
      if (t > 2 && t < 2.05) Object.assign(moons.list[0], { p: [3, 0.5, 0.5], v: [-9, 0, 0] });
      if (powers.shield.on > 0.9) for (const m of moons.list) assert.ok(Math.hypot(...m.p.map((c, k) => c - powers.shield.at[k])) > powers.shield.r);
    },
  });
});

test('lightning strikes once, when the fist comes down', () => {
  const { events } = perform(ACTS.lightning, 3.6);
  const strikes = events.filter((e) => e.kind === 'strike');
  assert.equal(strikes.length, 1);
  assert.ok(strikes[0].t > 2.2 && strikes[0].t < 2.8);
});

test('slow time nearly stops the moons', () => {
  const { powers } = perform(ACTS.slow, 3);
  assert.ok(powers.slow > 0.95);
});
