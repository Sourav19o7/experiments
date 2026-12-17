import * as THREE from 'three';
import { NOISE, pointMaterial, points } from './orb.js';
import { add, mix, size, smooth, sub, times, unit } from './body-math.js';
import { POWERS } from './powers.js';

const SPARKS = 9000;
const STRAND_POINTS = 2400;
const RINGS = 8;
const BALLS = 4;
const STRIKE_TIME = 0.55;

const rgb = (hex) => new THREE.Color(hex).toArray();
const INK = Object.fromEntries(Object.entries(POWERS).map(([id, { color }]) => [id, rgb(color)]));
const jitter = (k) => [(Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k];
const anyWay = () => unit([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);

const SPARK_VERTEX = /* glsl */ `
uniform float uScale;
attribute vec3 tint;
attribute vec2 look;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.0);
  vColor = tint;
  vAlpha = look.x;
  gl_Position = look.x < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  gl_PointSize = clamp(uScale * look.y / -mv.z, 1.0, 64.0);
}`;

class Sparks {
  constructor(orb) {
    this.next = 0;
    this.list = Array.from({ length: SPARKS }, () => ({ life: 0 }));
    const geometry = points({ position: [new Float32Array(SPARKS * 3), 3], tint: [new Float32Array(SPARKS * 3), 3], look: [new Float32Array(SPARKS * 2), 2] });
    for (const name of ['position', 'tint', 'look']) geometry.getAttribute(name).setUsage(THREE.DynamicDrawUsage);
    this.object = new THREE.Points(geometry, pointMaterial(SPARK_VERTEX, { uScale: orb.shared.uScale }, {}, true));
  }

  add(spark) {
    Object.assign(this.list[this.next], { drag: 1.5, rise: 0, wander: 0, size: 0.03, light: 0.5, cool: null, ...spark, age: 0 });
    this.next = (this.next + 1) % SPARKS;
  }

  burst(count, at, color, { speed, life, spread = 0.1, size: wide = 0.03, way = null, light = 0.5, rise = 0 }) {
    for (let i = 0; i < count; i++) {
      const out = way ? unit(add(anyWay(), way, 1.6)) : anyWay();
      this.add({
        p: add(at, anyWay(), spread * Math.cbrt(Math.random())), v: times(out, speed * (0.25 + Math.random() ** 2)), rise,
        life: life * (0.4 + 0.6 * Math.random()), size: wide * (0.5 + Math.random()), light, color: Math.random() < 0.2 ? [1, 1, 1] : color,
      });
    }
  }

  frame(dt, clock) {
    const { position, tint, look } = this.object.geometry.attributes;
    this.list.forEach((s, i) => {
      if (s.life <= 0) return;
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) { s.life = 0; look.array[i * 2] = 0; return; }
      const slow = Math.exp(-dt * s.drag);
      for (let k = 0; k < 3; k++) { s.v[k] *= slow; s.p[k] += s.v[k] * dt; }
      s.v[1] += s.rise * dt;
      if (s.wander) {
        s.p[0] += Math.sin(clock * 9 + s.p[1] * 7 + i) * s.wander * dt;
        s.p[2] += Math.cos(clock * 8 + s.p[1] * 6 + i) * s.wander * dt;
      }
      position.array.set(s.p, i * 3);
      tint.array.set(s.cool ? mix(s.color, s.cool, smooth(0.05, 0.6, t)) : s.color, i * 3);
      look.array[i * 2] = s.light * (1 - t) * Math.min(1, t * 12);
      look.array[i * 2 + 1] = s.size * (s.cool ? 1 - 0.6 * t : 1);
    });
    for (const a of [position, tint, look]) a.needsUpdate = true;
  }
}

const STRAND_VERTEX = /* glsl */ `
attribute vec3 along, tint;
attribute vec3 edge;
varying vec3 vTint;
varying vec2 vEdge;
void main(){
  vec3 view = normalize(cameraPosition - position);
  vec3 across = cross(normalize(along), view);
  across = normalize(across + vec3(1e-5, 0.0, 0.0));
  vTint = tint;
  vEdge = edge.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + across * edge.x * edge.y + view * 0.03, 1.0);
}`;
const STRAND_FRAGMENT = /* glsl */ `
varying vec3 vTint;
varying vec2 vEdge;
void main(){
  float off = abs(vEdge.x);
  float core = exp(-off * off * 130.0);
  float halo = exp(-off * off * 9.0) * (1.0 - off);
  gl_FragColor = vec4((mix(vTint, vec3(1.0), 0.8) * core * 1.5 + vTint * halo * 0.55) * vEdge.y, 1.0);
}`;

const glowing = (vertexShader, fragmentShader, uniforms = {}, side = THREE.DoubleSide) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, uniforms, side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});

// Ribbons that always face the viewer, rebuilt every frame: beams and lightning.
class Strands {
  constructor() {
    const geometry = points({
      position: [new Float32Array(STRAND_POINTS * 6), 3], along: [new Float32Array(STRAND_POINTS * 6), 3],
      tint: [new Float32Array(STRAND_POINTS * 6), 3], edge: [new Float32Array(STRAND_POINTS * 6), 3],
    });
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(STRAND_POINTS * 6), 1));
    for (const a of [...Object.values(geometry.attributes), geometry.index]) a.setUsage(THREE.DynamicDrawUsage);
    this.object = new THREE.Mesh(geometry, glowing(STRAND_VERTEX, STRAND_FRAGMENT));
    this.start();
  }

  start() { this.count = 0; this.corners = 0; }

  add(path, color, width, light = 1) {
    const { attributes, index } = this.object.geometry;
    if (this.count + path.length > STRAND_POINTS) return;
    path.forEach((p, i) => {
      const along = sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]);
      const wide = Array.isArray(width) ? width[0] + (width[1] - width[0]) * (i / (path.length - 1)) : width;
      const v = (this.count + i) * 2;
      for (const side of [0, 1]) {
        attributes.position.array.set(p, (v + side) * 3);
        attributes.along.array.set(along, (v + side) * 3);
        attributes.tint.array.set(color, (v + side) * 3);
        attributes.edge.array.set([side * 2 - 1, wide, light], (v + side) * 3);
      }
      if (i) { index.array.set([v - 2, v - 1, v, v - 1, v + 1, v], this.corners); this.corners += 6; }
    });
    this.count += path.length;
  }

  finish() {
    const { geometry } = this.object;
    geometry.setDrawRange(0, this.corners);
    for (const a of [...Object.values(geometry.attributes), geometry.index]) a.needsUpdate = true;
  }
}

function bolt(from, to, wild, steps = 5) {
  let path = [from, to];
  let shake = wild * size(sub(to, from));
  for (let s = 0; s < steps; s++) {
    path = path.flatMap((p, i) => (i ? [add(mix(path[i - 1], p, 0.5), jitter(shake)), p] : [p]));
    shake *= 0.52;
  }
  return path;
}

const PLASMA_VERTEX = 'uniform vec4 uBall; varying vec2 vAt; void main(){ vAt = position.xy; vec4 mv = viewMatrix * vec4(uBall.xyz, 1.0); mv.xyz += vec3(position.xy * uBall.w * 3.2, uBall.w); gl_Position = projectionMatrix * mv; }';
const PLASMA_FRAGMENT = /* glsl */ `
uniform float uTime, uLight;
uniform vec3 uInk;
varying vec2 vAt;
${NOISE}
void main(){
  float r = length(vAt) * 3.2;
  float depth = sqrt(max(0.0, 1.0 - r * r));
  vec3 q = vec3(vAt * 3.2, depth);
  float swirl = snoise(q * 1.9 + vec3(0.0, uTime * 1.7, uTime * 0.8)) * 0.6 + snoise(q * 4.6 - uTime * 2.6) * 0.4;
  float veins = pow(1.0 - abs(swirl), 7.0);
  float body = smoothstep(1.0, 0.94, r);
  vec3 color = uInk * (0.07 + 0.42 * veins + 0.5 * pow(1.0 - depth, 2.0)) * body + vec3(1.0) * (veins * 0.28 + exp(-r * r * 14.0) * 0.8) * body;
  color += uInk * 0.20 * exp(-max(0.0, r - 1.0) * 3.6) * (1.0 - body) * smoothstep(3.2, 2.0, r);
  gl_FragColor = vec4(color * uLight, 1.0);
}`;

const RING_VERTEX = 'varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RING_FRAGMENT = /* glsl */ `
uniform float uLight, uFine;
uniform vec3 uInk;
varying vec2 vAt;
void main(){
  float r = length(vAt);
  float edge = exp(-pow((r - 0.86) * uFine, 2.0));
  float inside = smoothstep(0.2, 0.86, r) * step(r, 0.86);
  gl_FragColor = vec4((mix(uInk, vec3(1.0), 0.5) * edge + uInk * inside * inside * 0.16) * uLight, 1.0);
}`;

const SHIELD_VERTEX = 'uniform vec4 uBall; varying vec3 vN, vP; void main(){ vN = normal; vP = uBall.xyz + position * uBall.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }';
const SHIELD_FRAGMENT = /* glsl */ `
uniform float uTime, uLight;
uniform vec3 uInk;
uniform vec4 uHit[4];
varying vec3 vN, vP;
float cells(vec2 p){
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  vec2 q = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
  return 0.5 - max(dot(q, s * 0.5), q.x);
}
void main(){
  vec3 n = normalize(vN);
  float facing = abs(dot(n, normalize(cameraPosition - vP)));
  float rim = pow(1.0 - facing, 2.6);
  float gap = cells(n.xy * 5.2 / (0.55 + 0.45 * n.z));
  float mesh = 1.0 - smoothstep(0.0, 0.035 + fwidth(gap), gap);
  float sweep = exp(-pow((fract(uTime * 0.45) * 3.0 - 1.5 - n.y) * 5.0, 2.0));
  float hit = 0.0;
  for (int i = 0; i < 4; i++) {
    float d = distance(vP, uHit[i].xyz) - uHit[i].w * 4.0;
    hit += exp(-d * d * 5.0) * exp(-uHit[i].w * 3.0);
  }
  float light = rim * 0.75 + mesh * (0.07 + 0.35 * sweep + 0.9 * hit + 0.25 * rim) + hit * 0.22 + 0.012;
  gl_FragColor = vec4(mix(uInk, vec3(1.0), clamp(hit * 0.5, 0.0, 0.6)) * light * uLight, 1.0);
}`;

export function createPowersView(orb) {
  const { uTime } = orb.shared;
  const group = new THREE.Group();
  const sparks = new Sparks(orb);
  const strands = new Strands();
  const put = (object, order = 5) => {
    object.frustumCulled = false;
    object.renderOrder = order;
    group.add(object);
    return object;
  };
  put(sparks.object, 6);
  put(strands.object);
  const square = new THREE.PlaneGeometry(2, 2);
  const light = (hex) => ({ uTime, uLight: { value: 0 }, uInk: { value: new THREE.Color(hex) } });
  const balls = Array.from({ length: BALLS }, () => put(new THREE.Mesh(square, glowing(PLASMA_VERTEX, PLASMA_FRAGMENT, { ...light(POWERS.ball.color), uBall: { value: new THREE.Vector4() } }))));
  const rings = Array.from({ length: RINGS }, () => ({ mesh: put(new THREE.Mesh(square, glowing(RING_VERTEX, RING_FRAGMENT, { ...light('#ffffff'), uFine: { value: 26 } }))), age: Infinity }));
  const dome = put(new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), glowing(SHIELD_VERTEX, SHIELD_FRAGMENT, {
    ...light(POWERS.shield.color), uBall: { value: new THREE.Vector4() }, uHit: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 9)) },
  }, THREE.FrontSide)));
  orb.scene.add(group);

  let nextRing = 0;
  let nextHit = 0;
  let clock = 0;
  let strikes = [];
  let bolts = [];
  let redraw = 0;
  let tick = 0;
  const owed = [0, 0];
  const flash = [0, 0];
  const front = new THREE.Vector3(0, 0, 1);
  const scratch = new THREE.Vector3();

  function ring(at, way, color, { from = 0.1, to = 2, life = 0.6, travel = 0, delay = 0, bright = 0.9 }) {
    const slot = rings[nextRing];
    nextRing = (nextRing + 1) % RINGS;
    Object.assign(slot, { at, way, from, to, life, travel, bright, age: -delay });
    slot.mesh.quaternion.setFromUnitVectors(front, scratch.fromArray(way));
    slot.mesh.material.uniforms.uInk.value.set(color);
  }

  const show = {
    shatter({ at, color, r }, metre) {
      const ink = rgb(color);
      sparks.burst(760, at, ink, { speed: 2.4 * metre, life: 1.3, spread: r, size: 0.034, light: 0.75 });
      sparks.burst(90, at, ink, { speed: 0.9 * metre, life: 1.9, spread: r, size: 0.09, light: 0.6 });
      ring(at, [0, 0, 1], color, { from: r, to: r + 0.75 * metre, life: 0.5 });
    },
    explode({ at, color, strength }, metre) {
      sparks.burst(Math.round(900 * strength), at, rgb(color), { speed: 3.2 * metre * strength, life: 1, size: 0.036, light: 0.8 });
      ring(at, [0, 0, 1], color, { from: 0.1, to: 1.2 * metre * strength, life: 0.6 });
      ring(at, unit([0.3, 1, 0.2]), color, { from: 0.1, to: 1.5 * metre * strength, life: 0.75 });
    },
    push({ at, way, color, side }, metre) {
      [0, 0.07, 0.14].forEach((delay, i) => ring(at, way, color, { from: 0.06 * metre, to: (0.55 + 0.25 * i) * metre, life: 0.6, travel: 1.7 * metre, delay, bright: 0.5 }));
      sparks.burst(420, at, rgb(color), { speed: 3.4 * metre, life: 0.6, way, size: 0.028, spread: 0.06 * metre, light: 0.5 });
    },
    strike({ at, hand, color, strength }, metre) {
      strikes.push({ at, hand, age: 0, strength });
      sparks.burst(800, at, rgb(color), { speed: 2.6 * metre, life: 0.9, way: [0, 1, 0], size: 0.032, light: 0.85, rise: -2 * metre });
      ring(at, [0, 1, 0], color, { from: 0.1, to: 2.2 * metre, life: 0.8 });
    },
    launch({ at, color }, metre) { ring(at, [0, 0, 1], color, { from: 0.1 * metre, to: 0.6 * metre, life: 0.4 }); },
    deflect({ at, color, strength }) {
      dome.material.uniforms.uHit.value[nextHit].set(...at, 0);
      nextHit = (nextHit + 1) % 4;
      sparks.burst(Math.round(90 * strength), at, rgb(color), { speed: 4, life: 0.5, size: 0.028 });
    },
    cast({ at, color }, metre) { ring(at, [0, 0, 1], color, { from: 0.01 * metre, to: 0.16 * metre, life: 0.25 }); },
  };

  function flame(dt, palm, side, strength, metre, drift) {
    owed[side] += dt * 1500 * strength;
    const base = add(palm.at, palm.out, 0.02 * metre);
    for (; owed[side] >= 1; owed[side]--) {
      const off = times([Math.random() - 0.5, 0, Math.random() - 0.5], 0.19 * metre * Math.sqrt(Math.random()));
      const middle = 1 - Math.min(1, size(off) / (0.095 * metre));
      sparks.add({
        p: add(add(base, off), [0, (Math.random() - 0.3) * 0.03 * metre, 0]),
        v: add(times([-off[0] * 1.3 + (Math.random() - 0.5) * 0.16 * metre, (0.4 + 0.75 * middle * Math.random()) * metre, -off[2] * 1.3], 1), drift, 0.25 * metre),
        rise: 0.35 * metre, drag: 1.2, wander: 0.09 * metre, life: (0.28 + 0.7 * middle) * (0.6 + 0.6 * Math.random()),
        size: 0.046 * metre * (0.5 + 0.7 * Math.random()), light: 0.14, color: [1, 0.55, 0.16], cool: [0.75, 0.08, 0.02],
      });
    }
    if (Math.random() < dt * 22) sparks.add({ p: base, v: times(add(anyWay(), [0, 2, 0]), 0.45 * metre), rise: 0.5 * metre, wander: 0.5, life: 1.3, size: 0.026, light: 0.9, color: [1, 0.6, 0.2] });
  }

  const glows = [null, null];
  return {
    glows,
    frame(dt, powers, events, figure) {
      clock += dt;
      const metre = figure?.metre ?? 3;
      for (const e of events) {
        show[e.kind]?.(e, metre);
        if (e.kind === 'push') flash[powers.hands.findIndex((h) => powers.clock - h.pushed < 0.02)] = 1;
      }
      strands.start();
      redraw -= dt;
      const fresh = redraw <= 0;
      if (fresh) { redraw = 1 / 26; bolts = []; }

      powers.hands.forEach((hand, side) => {
        const palm = figure?.palms[side];
        glows[side] = null;
        flash[side] *= Math.exp(-dt * 5);
        if (!palm) return;
        if (hand.beam) {
          const { from, to, hit } = hand.beam;
          const beat = 0.9 + 0.1 * Math.sin(clock * 70);
          strands.add([from, mix(from, to, 0.5), to], INK.laser, [0.055 * metre * beat, (hit ? 0.055 : 0.02) * metre * beat], 1.1);
          if (hit) sparks.burst(Math.ceil(dt * 620), to, [1, 0.35, 0.25], { speed: 1.9 * metre, life: 0.45, way: unit(sub(from, to)), spread: 0.02, size: 0.03, light: 0.9 });
          sparks.add({ p: from, v: [0, 0, 0], life: 0.05, size: 0.16 * metre, light: 0.8, color: INK.laser });
          sparks.add({ p: from, v: [0, 0, 0], life: 0.05, size: 0.06 * metre, light: 1, color: [1, 0.85, 0.85] });
          glows[side] = { at: from, color: POWERS.laser.color, strength: 0.6 };
        }
        if (hand.flame > 0.02) {
          flame(dt, palm, side, hand.flame, metre, hand.v);
          glows[side] = { at: add(palm.at, [0, 0.12 * metre, 0]), color: POWERS.fire.color, strength: hand.flame * (0.85 + 0.15 * Math.sin(clock * 23 + side)) };
        }
        if (hand.storm > 0.02) {
          if (fresh) {
            const sky = add(palm.at, [(Math.random() - 0.5) * 2.4, 7, -2]);
            bolts.push([bolt(sky, palm.at, 0.16, 6), [0.07 * metre, 0.04 * metre], hand.storm]);
            for (let i = 0; i < 5; i++) bolts.push([bolt(palm.at, add(palm.at, anyWay(), metre * (0.12 + 0.3 * Math.random() * hand.storm)), 0.3, 4), [0.022 * metre, 0.004 * metre], hand.storm]);
          }
          glows[side] = { at: palm.at, color: POWERS.lightning.color, strength: hand.storm * (0.7 + 0.5 * Math.random()) };
        }
        if (powers.shield.on > 0.05 && !glows[side]) glows[side] = { at: palm.at, color: POWERS.shield.color, strength: powers.shield.on * 0.55, shine: 0.35 };
        if (powers.ball) glows[side] = { at: powers.ball.at, color: POWERS.ball.color, strength: 0.2 + 0.5 * powers.charge, shine: 0.16 };
        if (flash[side] > 0.05) glows[side] = { at: palm.at, color: POWERS.push.color, strength: flash[side], shine: 0.22 };
        if (hand.two.on) {
          glows[side] = { at: palm.tip, color: POWERS.slow.color, strength: 0.6 };
          if ((tick -= dt) <= 0) {
            tick = 0.42;
            ring(palm.tip, [0, 0, 1], POWERS.slow.color, { from: 0.02 * metre, to: 1.15 * metre, life: 1.7, bright: 0.3 });
          }
        }
      });

      const { ball } = powers;
      if (ball && figure) {
        if (fresh) figure.palms.forEach((palm) => {
          for (let i = 0; i < 3; i++) bolts.push([bolt(add(palm.at, jitter(0.06 * metre)), add(ball.at, anyWay(), ball.r * 0.7), 0.16, 4), [0.010 * metre, 0.014 * metre], 0.3 + 0.4 * ball.charge, INK.ball]);
        });
        if (Math.random() < dt * 160 * ball.charge) {
          const way = anyWay();
          sparks.add({ p: add(ball.at, way, 0.34 * metre), v: times(way, -0.75 * metre), drag: 0, life: 0.38, size: 0.026, light: 0.8, color: INK.ball });
        }
      }
      for (const [path, width, strength, color = INK.lightning] of bolts) strands.add(path, color, width, strength);
      strikes = strikes.filter((s) => (s.age += dt) < STRIKE_TIME);
      for (const s of strikes) {
        if (fresh || !s.path) { s.path = bolt(add(s.at, [(Math.random() - 0.5) * 3, 9, -3]), s.at, 0.13, 6); s.side = bolt(s.hand, s.at, 0.2, 5); }
        const fade = (1 - s.age / STRIKE_TIME) ** 1.5;
        strands.add(s.path, INK.lightning, 0.15 * metre, 1.7 * fade);
        strands.add(s.side, INK.lightning, 0.07 * metre, 1.1 * fade);
      }
      strands.finish();

      const shown = [...(ball ? [{ ...ball, light: 0.45 + 0.55 * ball.charge }] : []), ...powers.flying.map((b) => ({ ...b, light: 1 }))];
      balls.forEach((mesh, i) => {
        const b = shown[i];
        mesh.visible = Boolean(b);
        if (!b) return;
        mesh.material.uniforms.uBall.value.set(...b.at, b.r);
        mesh.material.uniforms.uLight.value = b.light;
      });
      for (const b of powers.flying) sparks.burst(Math.ceil(dt * 420), b.at, INK.ball, { speed: 0.5, life: 0.55, spread: b.r, size: 0.04 });

      for (const slot of rings) {
        slot.age += dt;
        const t = slot.age / slot.life;
        slot.mesh.visible = t >= 0 && t < 1;
        if (!slot.mesh.visible) continue;
        const out = 1 - (1 - t) ** 2.4;
        slot.mesh.position.fromArray(add(slot.at, slot.way, slot.travel * out));
        const wide = slot.from + (slot.to - slot.from) * out;
        slot.mesh.scale.setScalar(wide);
        slot.mesh.material.uniforms.uFine.value = 26 * Math.max(0.6, wide / (0.35 * metre));
        slot.mesh.material.uniforms.uLight.value = (1 - t) ** 1.6 * slot.bright;
      }

      const dome_ = dome.material.uniforms;
      dome.visible = powers.shield.on > 0.02;
      dome_.uLight.value = powers.shield.on;
      dome_.uBall.value.set(...powers.shield.at, powers.shield.r * (0.82 + 0.18 * powers.shield.on));
      for (const hit of dome_.uHit.value) hit.w += dt;
      sparks.frame(dt, clock);
    },
  };
}
