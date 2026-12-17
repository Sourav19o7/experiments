import * as THREE from 'three';
import { NOISE, pointMaterial, points } from './orb.js';
import { CAMERA_Z, FARTHEST, Footing, GROUND, heightAt, curve, hills, landSpot, slopeAt } from './land.js';
import { LOOKS, Moons } from './moons.js';
import { clamp, smooth } from './body-math.js';

const LAND_POINTS = 230000;
const SOLID_ROWS = 220;
const SOLID_COLUMNS = 300;
const STARS = 7000;
const PLANET_POINTS = 60000;
const RING_POINTS = 22000;
const MOON_POINTS = 2600;
const WAVES = 10;
const PLANET = { at: [23, 7.5, -50], r: 9.5 };

const LAND = /* glsl */ `
uniform float uGround, uLift, uTime, uShown;
uniform vec4 uWave[WAVES];
uniform vec3 uWaveColor[WAVES];
uniform vec4 uTouch[2];
attribute vec2 rise;
attribute vec3 slope;
vec3 gLight;
vec3 land(float drop){
  vec3 p = vec3(position.x, uGround + rise.x * (1.0 + uLift) + rise.y - drop, position.z);
  gLight = vec3(0.0);
  for (int i = 0; i < WAVES; i++) {
    vec4 w = uWave[i];
    if (w.w < 0.01) continue;
    float d = distance(p.xz, w.xy);
    float front = d - w.z * 6.5;
    float ring = exp(-front * front * 1.6) * w.w * exp(-w.z * 1.1) / (1.0 + d * 0.10);
    p.y += ring * 0.26;
    gLight += uWaveColor[i] * ring * 0.24;
  }
  gLight = gLight / (1.0 + 0.8 * max(gLight.r, max(gLight.g, gLight.b)));
  for (int i = 0; i < 2; i++) {
    vec2 off = p.xz - uTouch[i].xz;
    float near = uTouch[i].w * exp(-dot(off, off) * 0.55);
    p.y += near * 0.28;
    gLight += vec3(0.9, 0.85, 1.0) * near * 0.35;
  }
  return p;
}
const vec3 KEY = vec3(-0.5241, 0.6671, 0.5294);
const vec3 LOW = vec3(0.8165, 0.2449, -0.5229);
vec3 tone(vec3 p, vec3 n){
  float key = max(0.0, dot(n, KEY));
  float low = max(0.0, dot(n, LOW));
  float high = smoothstep(0.4, 5.5, p.y - uGround);
  vec3 shade = mix(vec3(0.09, 0.13, 0.44), vec3(0.27, 0.24, 0.72), high);
  return shade * (0.16 + 0.85 * key) + vec3(0.46, 0.32, 0.95) * low * low * 1.25 + vec3(0.62, 0.66, 1.0) * high * key * key * 0.35;
}
float haze(float away){ return exp(-max(0.0, away - 9.0) * 0.019); }`;

const LAND_VERTEX = /* glsl */ `
uniform float uScale;
uniform vec3 uFigure;
attribute vec4 seed;
varying vec3 vColor;
varying float vAlpha;
${LAND}
void main(){
  vec3 p = land(0.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float away = -mv.z;
  vec3 n = normalize(vec3(slope.x * (1.0 + uLift), slope.y, slope.z * (1.0 + uLift)));
  float level = (p.y - uGround - rise.y) * 1.35;
  float line = 1.0 - smoothstep(0.0, 0.11, abs(fract(level) - 0.5));
  line *= smoothstep(0.25, 1.0, rise.x) * (1.0 - smoothstep(0.75, 0.97, slope.y) * 0.8);
  float lit = exp(-dot(p.xz - uFigure.xy, p.xz - uFigure.xy) * 0.22) * uFigure.z;
  vColor = tone(p, n) * (1.0 + line * 1.1) * mix(1.0, 1.7, smoothstep(0.6, 5.0, rise.x)) + vec3(0.95, 0.91, 0.85) * lit * 0.28 + gLight * 1.3;
  float edge = smoothstep(1.2, 3.0, away);
  vAlpha = (0.40 + 0.3 * seed.y + 0.45 * line + min(1.0, dot(gLight, vec3(0.5)))) * haze(away) * edge * uShown;
  mv.xyz *= 0.994;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * (0.010 + 0.010 * seed.x * seed.x * seed.x) / pow(away, 0.86), 1.0, 7.0);
}`;

const LAND_SOLID_VERTEX = /* glsl */ `
uniform vec3 uFigure;
varying vec3 vColor;
${LAND}
void main(){
  vec3 p = land(0.01);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec3 n = normalize(vec3(slope.x * (1.0 + uLift), slope.y, slope.z * (1.0 + uLift)));
  float lit = exp(-dot(p.xz - uFigure.xy, p.xz - uFigure.xy) * 0.30) * uFigure.z;
  vColor = (tone(p, n) * 0.11 * haze(-mv.z) + vec3(0.95, 0.91, 0.85) * lit * 0.05 + gLight * 0.10) * uShown;
  gl_Position = projectionMatrix * mv;
}`;
const FLAT_FRAGMENT = 'varying vec3 vColor; void main(){ gl_FragColor = vec4(vColor, 1.0); }';

const SKY_FRAGMENT = /* glsl */ `
varying vec2 vUv;
${NOISE}
float cloud(vec3 p){
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 5; i++) { sum += size * snoise(p); p = p * 2.03 + 11.7; size *= 0.5; }
  return sum;
}
void main(){
  vec2 p = (vUv - 0.5) * vec2(3.4, 1.7);
  float lean = p.y - p.x * 0.42 - 0.12;
  float warp = cloud(vec3(p * 1.1, 2.0));
  float band = exp(-pow(abs(lean + warp * 0.24) * 2.1, 2.0));
  float body = smoothstep(-0.35, 0.9, cloud(vec3(p * 1.7 + warp * 0.6, 7.0)) + 0.25);
  float dust = smoothstep(0.05, 0.65, cloud(vec3(p * 3.1 - warp, 19.0)) + 0.15) * exp(-pow(abs(lean) * 4.0, 2.0));
  vec3 color = mix(vec3(0.020, 0.030, 0.115), vec3(0.135, 0.050, 0.150), smoothstep(-0.5, 0.8, cloud(vec3(p * 0.9, 31.0)) + p.x * 0.35));
  color = color * band * body * (1.0 - 0.75 * dust) * 0.40 + vec3(0.002, 0.003, 0.009);
  gl_FragColor = vec4(color, 1.0);
}`;

const STAR_VERTEX = /* glsl */ `
uniform float uTime, uScale, uShown;
attribute vec4 seed;
attribute vec3 tint;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.0);
  float big = pow(seed.x, 26.0);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + 2.4 * seed.y) + seed.z * 40.0);
  vColor = tint;
  vAlpha = (0.16 + 0.42 * seed.w * seed.w + 0.8 * big) * twinkle * uShown;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * (0.10 + 0.07 * seed.w + 0.30 * big) / -mv.z, 1.0, 9.0);
}`;

const PLANET_VERTEX = /* glsl */ `
uniform float uTime, uScale, uShown;
uniform vec3 uPlanet;
attribute vec4 seed;
attribute float ring;
varying vec3 vColor;
varying float vAlpha;
${NOISE}
const vec3 SUN = vec3(-0.70, 0.40, 0.59);
vec3 tilt(vec3 v){ float c = cos(0.42), s = sin(0.42); v = vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); float d = cos(0.30), e = sin(0.30); return vec3(v.x, d * v.y - e * v.z, e * v.y + d * v.z); }
void main(){
  float turn = uTime * (ring > 0.5 ? 0.05 / position.y : 0.02);
  vec3 q = ring > 0.5 ? vec3(position.x * cos(turn) - position.z * sin(turn), 0.0, position.x * sin(turn) + position.z * cos(turn)) : position;
  vec3 n = tilt(q);
  if (ring < 0.5) n = normalize(n + (seed.xyz - 0.5) * 0.014);
  vec3 p = uPlanet + n * RADIUS;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec3 eye = normalize(cameraPosition - p);
  if (ring > 0.5) {
    float r = position.y;
    float along = dot(n, SUN);
    float shadow = along < 0.0 ? smoothstep(0.9, 1.08, length(n - SUN * along)) : 1.0;
    float gaps = 0.35 + 0.65 * smoothstep(-0.25, 0.35, snoise(vec3(r * 9.0, 1.0, 4.0))) ;
    gaps *= 1.0 - 0.85 * exp(-pow((r - 1.86) * 26.0, 2.0));
    vColor = mix(vec3(1.0, 0.62, 0.42), vec3(0.72, 0.58, 1.0), smoothstep(1.4, 2.35, r));
    vAlpha = 0.36 * gaps * mix(0.06, 1.0, shadow) * (0.5 + 0.5 * seed.x);
  } else {
    float face = dot(n, eye);
    float day = smoothstep(-0.12, 0.75, dot(n, SUN));
    float bands = snoise(vec3(q.y * 5.5 + 0.35 * snoise(vec3(q * 2.2 + uTime * 0.01)), 2.0, 0.5));
    vec3 skin = mix(vec3(0.95, 0.46, 0.44), vec3(0.50, 0.40, 0.98), smoothstep(-0.55, 0.6, bands));
    float rim = pow(1.0 - clamp(face, 0.0, 1.0), 3.0);
    vColor = skin + vec3(0.45, 0.5, 1.0) * rim * 0.8;
    vAlpha = (day * (0.27 + 0.20 * bands) + rim * 0.22 * smoothstep(-0.6, 0.3, dot(n, SUN))) * smoothstep(-0.02, 0.1, face);
  }
  vAlpha *= uShown;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * (0.075 + 0.05 * seed.y) / -mv.z, 1.0, 6.0);
}`;

const MOON = /* glsl */ `
uniform vec4 uMoon[MOONS], uMoonTurn[MOONS];
uniform vec4 uMoonColor[MOONS];
uniform float uMetre;
vec3 turned(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
const vec3 KEY = vec3(-0.5241, 0.6671, 0.5294);
const vec3 BACK = vec3(0.7448, 0.2979, -0.5971);`;

const MOON_SOLID_VERTEX = /* glsl */ `
attribute float moon;
varying vec3 vNormal, vPlace;
varying vec4 vInk;
${MOON}
void main(){
  int i = int(moon + 0.5);
  vNormal = turned(uMoonTurn[i], normal);
  vPlace = uMoon[i].xyz + turned(uMoonTurn[i], position) * uMoon[i].w;
  vInk = uMoonColor[i];
  gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
}`;
const MOON_SOLID_FRAGMENT = /* glsl */ `
uniform float uShown;
varying vec3 vNormal, vPlace;
varying vec4 vInk;
const vec3 KEY = vec3(-0.5241, 0.6671, 0.5294);
const vec3 BACK = vec3(0.7448, 0.2979, -0.5971);
void main(){
  vec3 n = normalize(vNormal), eye = normalize(cameraPosition - vPlace);
  float facing = clamp(dot(n, eye), 0.0, 1.0);
  float key = max(0.0, 0.2 + 0.8 * dot(n, KEY));
  float edge = pow(1.0 - facing, 2.8);
  vec3 color = vInk.rgb * (0.015 + 0.30 * key * key + 0.12 * vInk.a) + mix(vInk.rgb, vec3(0.28, 0.33, 1.0), clamp(0.5 + 0.8 * dot(n, BACK), 0.0, 1.0)) * edge * (0.45 + 0.5 * vInk.a);
  gl_FragColor = vec4(color * uShown, 1.0);
}`;
const MOON_CLOUD_VERTEX = /* glsl */ `
uniform float uScale, uShown, uTime;
attribute float moon;
attribute vec4 seed;
varying vec3 vColor;
varying float vAlpha;
${MOON}
void main(){
  int i = int(moon + 0.5);
  float r = uMoon[i].w, glow = uMoonColor[i].a;
  bool ring = seed.w > 1.5;
  vec3 local = position;
  if (ring) { float t = uTime * 0.5 / position.y; local = vec3(position.x * cos(t) - position.z * sin(t), 0.0, position.x * sin(t) + position.z * cos(t)); }
  vec3 n = turned(uMoonTurn[i], normal);
  if (ring) local = vec3(local.x, local.x * 0.34 + local.z * 0.22, local.z);
  else { float fly = step(0.9, seed.x); local = turned(uMoonTurn[i], local) * (1.01 + fly * (0.06 + 0.5 * glow) * seed.y); }
  vec3 p = uMoon[i].xyz + local * r;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float facing = dot(n, normalize(cameraPosition - p));
  float key = max(0.0, dot(n, KEY));
  vColor = uMoonColor[i].rgb * (1.0 + glow);
  vAlpha = ring ? 0.30 + 0.4 * glow : (0.05 + 0.5 * key * key + 0.25 * pow(1.0 - clamp(facing, 0.0, 1.0), 2.0) + 0.2 * glow) * smoothstep(-0.05, 0.15, facing);
  vAlpha *= uShown * (0.7 + 0.3 * seed.z);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * (0.0078 + 0.004 * seed.z) / -mv.z, 1.0, 9.0);
}`;

const random4 = () => [Math.random(), Math.random(), Math.random(), Math.random()];

function landGeometries() {
  const [rows, columns] = [SOLID_ROWS, SOLID_COLUMNS];
  const count = rows * columns;
  const grid = { position: new Float32Array(count * 3), rise: new Float32Array(count * 2), slope: new Float32Array(count * 3) };
  for (let i = 0; i < count; i++) {
    const [x, z] = landSpot((i % columns) / (columns - 1), Math.floor(i / columns) / (rows - 1));
    grid.position.set([x, 0, z], i * 3);
    grid.rise.set([hills(x, z), curve(x, z)], i * 2);
    grid.slope.set(slopeAt(x, z, 0.05 + 0.004 * Math.hypot(x, z - CAMERA_Z)), i * 3);
  }
  const cells = (rows - 1) * (columns - 1);
  const index = new Uint32Array(cells * 6);
  const seen = new Float32Array(cells);
  let total = 0;
  for (let cell = 0; cell < cells; cell++) {
    const a = Math.floor(cell / (columns - 1)) * columns + (cell % (columns - 1));
    index.set([a, a + 1, a + columns, a + 1, a + columns + 1, a + columns], cell * 6);
    const [x, , z] = grid.position.subarray(a * 3);
    const [nx, ny, nz] = grid.slope.subarray(a * 3);
    const eye = [-x, -GROUND - grid.rise[a * 2], CAMERA_Z - z];
    const facing = (nx * eye[0] + ny * eye[1] + nz * eye[2]) / Math.hypot(...eye) / ny;
    seen[cell] = total += clamp(facing, 0.12, 8);
  }

  const cloud = { position: new Float32Array(LAND_POINTS * 3), rise: new Float32Array(LAND_POINTS * 2), slope: new Float32Array(LAND_POINTS * 3), seed: new Float32Array(LAND_POINTS * 4) };
  for (let i = 0, cell = 0; i < LAND_POINTS; i++) {
    const goal = ((i + Math.random()) / LAND_POINTS) * total;
    while (seen[cell] < goal && cell < cells - 1) cell++;
    const a = index[cell * 6];
    let [u, v] = [Math.random(), Math.random()];
    const far = u + v > 1;
    if (far) [u, v] = [1 - u, 1 - v];
    const [p, q, r] = far ? [a + columns + 1, a + columns, a + 1] : [a, a + 1, a + columns];
    for (const name of ['position', 'rise', 'slope']) {
      const size = name === 'rise' ? 2 : 3;
      for (let k = 0; k < size; k++) cloud[name][i * size + k] = grid[name][p * size + k] * (1 - u - v) + grid[name][q * size + k] * u + grid[name][r * size + k] * v;
    }
    cloud.seed.set(random4(), i * 4);
  }
  const sizes = { position: 3, rise: 2, slope: 3, seed: 4 };
  const [solid, scattered] = [grid, cloud].map((parts) => points(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, [v, sizes[k]]]))));
  solid.setIndex(new THREE.BufferAttribute(index, 1));
  return [solid, scattered];
}

const onBall = (i, count) => {
  const y = 1 - (2 * (i + 0.5)) / count;
  const ring = Math.sqrt(1 - y * y);
  const turn = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(turn) * ring, y, Math.sin(turn) * ring];
};

function starGeometry() {
  const position = new Float32Array(STARS * 3);
  const seed = new Float32Array(STARS * 4);
  const tint = new Float32Array(STARS * 3);
  const colors = [[1, 0.93, 0.82], [0.72, 0.8, 1], [1, 0.74, 0.6], [0.95, 0.95, 1]];
  for (let i = 0; i < STARS; i++) {
    const x = (Math.random() - 0.5) * 190;
    const inBand = Math.random() < 0.45;
    const y = inBand ? x * 0.36 + 9 + (Math.random() + Math.random() + Math.random() - 1.5) * 18 : -12 + Math.random() * 64;
    position.set([x, y, -100], i * 3);
    seed.set(random4(), i * 4);
    tint.set(colors[Math.floor(Math.random() * 4)], i * 3);
  }
  return points({ position: [position, 3], seed: [seed, 4], tint: [tint, 3] });
}

const onRing = (inner, outer) => {
  const r = Math.sqrt(inner ** 2 + Math.random() * (outer ** 2 - inner ** 2));
  const turn = Math.random() * Math.PI * 2;
  return [Math.cos(turn) * r, r, Math.sin(turn) * r];
};

function planetGeometry() {
  const count = PLANET_POINTS + RING_POINTS;
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const ring = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const onSphere = i < PLANET_POINTS;
    position.set(onSphere ? onBall(i, PLANET_POINTS) : onRing(1.42, 2.35), i * 3);
    ring[i] = onSphere ? 0 : 1;
    seed.set(random4(), i * 4);
  }
  return points({ position: [position, 3], seed: [seed, 4], ring: [ring, 1] });
}

// Craters and bumps, different on each moon.
function roughness(index) {
  const pits = Array.from({ length: 26 }, (_, k) => ({ at: onBall(((k * 11 + index * 5) % 41) + 0.3 * index, 42), r: 0.1 + 0.34 * (((k * 5 + index * 2) % 13) / 13) ** 2.2 }));
  return ([x, y, z]) => pits.reduce((sum, { at, r }) => {
    const d = Math.acos(clamp(x * at[0] + y * at[1] + z * at[2], -1, 1)) / r;
    return sum + (d < 1 ? (d * d - 1) ** 3 * 0.2 * r : 0) + 0.045 * r * Math.exp(-(((d - 1) / 0.28) ** 2));
  }, 1 + 0.035 * Math.sin(x * 3.1 + index) * Math.cos(y * 2.7 - index) + 0.02 * Math.sin(z * 6 + x * 4 + index * 2));
}

function roughPoint(dir, rough) {
  const at = (d) => { const n = Math.hypot(...d); const u = d.map((c) => c / n); return u.map((c) => c * rough(u)); };
  const p = at(dir);
  const side = Math.abs(dir[1]) < 0.9 ? [dir[2], 0, -dir[0]] : [0, -dir[2], dir[1]];
  const n = Math.hypot(...side);
  const e1 = side.map((c) => c / n);
  const e2 = [dir[1] * e1[2] - dir[2] * e1[1], dir[2] * e1[0] - dir[0] * e1[2], dir[0] * e1[1] - dir[1] * e1[0]];
  const [a, b] = [e1, e2].map((e) => at(dir.map((c, k) => c + e[k] * 0.012)).map((c, k) => c - p[k]));
  const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const way = Math.sign(normal[0] * dir[0] + normal[1] * dir[1] + normal[2] * dir[2]) / Math.hypot(...normal);
  return { p, n: normal.map((c) => c * way) };
}

function moonGeometries() {
  const ball = new THREE.IcosahedronGeometry(1, 15).getAttribute('position');
  const solid = { position: [], normal: [], moon: [] };
  const cloud = { position: [], normal: [], moon: [], seed: [] };
  LOOKS.forEach((look, i) => {
    const rough = roughness(i);
    for (let v = 0; v < ball.count; v++) {
      const { p, n } = roughPoint([ball.getX(v), ball.getY(v), ball.getZ(v)], rough);
      solid.position.push(...p);
      solid.normal.push(...n);
      solid.moon.push(i);
    }
    const count = Math.round(MOON_POINTS * (0.4 + look.r * 2.6));
    for (let k = 0; k < count; k++) {
      const { p, n } = roughPoint(onBall(k, count), rough);
      cloud.position.push(...p);
      cloud.normal.push(...n);
      cloud.moon.push(i);
      cloud.seed.push(Math.random(), Math.random(), Math.random(), 0);
    }
    if (look.ring) for (let k = 0; k < 2400; k++) {
      cloud.position.push(...onRing(1.45, 2.1));
      cloud.normal.push(0, 1, 0);
      cloud.moon.push(i);
      cloud.seed.push(0, 0, Math.random(), 2);
    }
  });
  const pack = (parts, sizes) => points(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, [new Float32Array(v), sizes[k]]])));
  const sizes = { position: 3, normal: 3, moon: 1, seed: 4 };
  return [pack(solid, sizes), pack(cloud, sizes)];
}

function paintSky(renderer) {
  const target = new THREE.WebGLRenderTarget(1536, 864, { type: THREE.HalfFloatType });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SKY_FRAGMENT,
  }));
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target.texture;
}

const IVORY = new THREE.Color('#f3ead9');

export function createCosmos(orb) {
  const moons = new Moons();
  const footing = new Footing();
  const { uTime, uScale } = orb.shared;
  const uShown = { value: 0 };
  const vectors = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  const land = {
    uTime, uScale, uShown, uGround: { value: GROUND }, uLift: { value: 0 }, uFigure: { value: new THREE.Vector3() },
    uWave: { value: vectors(WAVES) }, uWaveColor: { value: Array.from({ length: WAVES }, () => new THREE.Color()) }, uTouch: { value: vectors(2) },
  };
  const bodies = {
    uTime, uScale, uShown, uMetre: { value: 1 }, uMoon: { value: vectors(LOOKS.length) }, uMoonTurn: { value: vectors(LOOKS.length) },
    uMoonColor: { value: LOOKS.map(({ color }) => { const c = new THREE.Color(color); return new THREE.Vector4(c.r, c.g, c.b, 0); }) },
  };
  const uPlanet = { value: new THREE.Vector3(...PLANET.at) };
  const group = new THREE.Group();
  const add = (object, order) => {
    object.frustumCulled = false;
    object.renderOrder = order;
    group.add(object);
    return object;
  };
  const solid = (vertexShader, fragmentShader, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, defines });

  const sky = add(new THREE.Mesh(new THREE.PlaneGeometry(230, 120), new THREE.ShaderMaterial({
    uniforms: { uSky: { value: paintSky(orb.renderer) }, uShown },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uSky; uniform float uShown; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uSky, vUv).rgb * uShown, 1.0); }',
    depthWrite: false,
  })), -10);
  sky.geometry.translate(0, 14, -104);
  const planet = add(new THREE.Mesh(new THREE.SphereGeometry(PLANET.r * 0.985, 64, 40), new THREE.ShaderMaterial({
    uniforms: { uPlanet, uShown },
    vertexShader: 'uniform vec3 uPlanet; varying vec3 vN, vP; void main(){ vN = normal; vP = position + uPlanet; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform float uShown; varying vec3 vN, vP; void main(){
      vec3 n = normalize(vN);
      float day = smoothstep(-0.15, 0.9, dot(n, vec3(-0.70, 0.40, 0.59)));
      float rim = pow(1.0 - clamp(dot(n, normalize(cameraPosition - vP)), 0.0, 1.0), 4.0);
      gl_FragColor = vec4((vec3(0.10, 0.045, 0.13) * day + vec3(0.14, 0.15, 0.55) * rim * (0.15 + day)) * uShown, 1.0);
    }`,
  })), -9);
  const landDefines = { WAVES };
  const [landSolid, landCloud] = landGeometries();
  add(new THREE.Mesh(landSolid, Object.assign(solid(LAND_SOLID_VERTEX, FLAT_FRAGMENT, land, landDefines), { side: THREE.DoubleSide })), -8);
  const moonDefines = { MOONS: LOOKS.length };
  const [moonSolid, moonCloud] = moonGeometries();
  add(new THREE.Mesh(moonSolid, solid(MOON_SOLID_VERTEX, MOON_SOLID_FRAGMENT, bodies, moonDefines)), -7);
  add(new THREE.Points(starGeometry(), pointMaterial(STAR_VERTEX, { uTime, uScale, uShown }, {}, true)), 3);
  add(new THREE.Points(planetGeometry(), pointMaterial(PLANET_VERTEX, { uTime, uScale, uShown, uPlanet }, { RADIUS: PLANET.r.toFixed(2) }, true)), 3);
  add(new THREE.Points(landCloud, pointMaterial(LAND_VERTEX, land, landDefines, true)), 3);
  add(new THREE.Points(moonCloud, pointMaterial(MOON_CLOUD_VERTEX, bodies, moonDefines, true)), 3);
  orb.scene.add(group);

  const ages = new Array(WAVES).fill(99);
  let nextWave = 0;
  const color = new THREE.Color();
  function wave([x, , z], strength, tint = IVORY) {
    ages[nextWave] = 0;
    land.uWave.value[nextWave].set(x, z, 0, strength);
    land.uWaveColor.value[nextWave].copy(color.set(tint));
    nextWave = (nextWave + 1) % WAVES;
  }

  const ripples = orb.tethers.map((t) => t.ripple);
  let shown = true;
  let raised = false;
  const mouse = { key: 'mouse', at: [0, 0, 0], closed: 0, settles: 0 };
  const ray = new THREE.Vector3();
  const aimAt = ({ x, y }, z) => {
    const near = (CAMERA_Z - z) / CAMERA_Z;
    return [x * orb.view.halfWidth * near, y * orb.view.halfHeight * near, z];
  };
  const moonUnder = (spot) => moons.list.find((m) => {
    const at = aimAt(spot, m.p[2]);
    return Math.hypot(at[0] - m.p[0], at[1] - m.p[1]) < m.r + 0.18;
  });

  return {
    moons, footing, wave,
    get shown() { return shown; },
    set shown(on) { shown = on; },
    grab(spot) {
      const moon = shown && moonUnder(spot);
      if (!moon || moon.held !== null) return false;
      Object.assign(mouse, { at: aimAt(spot, moon.p[2]), moon, closed: 0, pressed: true });
      return true;
    },
    drag(spot) { if (mouse.pressed) mouse.at = aimAt(spot, mouse.moon.p[2]); },
    release() { mouse.pressed = false; },
    tap({ x, y }) {
      if (!shown) return;
      ray.set(x * orb.view.halfWidth, y * orb.view.halfHeight, 0).sub(orb.camera.position).normalize();
      const far = ray.y < -0.02 ? Math.min(FARTHEST * 0.4, (land.uGround.value - orb.camera.position.y) / ray.y) : 9;
      const at = orb.camera.position.clone().addScaledVector(ray, far).toArray();
      wave(at, 0.9);
      moons.push(aimAt({ x, y }, 0), 0.8);
    },
    frame(dt, figure, phones, { busy = [false, false], slow = 0 } = {}) {
      uShown.value += ((shown ? 1 : 0) - uShown.value) * (1 - Math.exp(-dt * 2.6));
      group.visible = uShown.value > 0.004;
      if (!group.visible) return;
      planet.visible = uShown.value > 0.2;
      const body = figure?.visible ? figure : null;
      const steps = footing.step(dt, body ? body.feet : [{ at: [0, 0, 0], sure: 0 }, { at: [0, 0, 0], sure: 0 }], body ? body.metre : 3);
      for (const s of steps) {
        wave(s.at, s.strength);
        if (s.strength > 0.75) moons.push(s.at, s.strength * 0.7);
      }
      const level = footing.level;
      land.uGround.value = level;

      const up = body ? smooth(-0.1, 0.45, (Math.min(...body.palms.map((p) => p.at[1])) - body.head.at[1]) / body.metre) * Math.min(...body.palms.map((p) => p.sure)) : 0;
      land.uLift.value += (up * 1.15 - land.uLift.value) * (1 - Math.exp(-dt * (up > land.uLift.value ? 2.2 : 4.5)));
      if (up > 0.8) raised = true;
      else if (raised && up < 0.15) {
        raised = false;
        wave(body ? body.chest : orb.center.toArray(), 1, '#b9a4ff');
      }

      const hands = [];
      const limbs = [];
      if (body) {
        const J = body.joints;
        body.palms.forEach((palm, side) => {
          const low = palm.sure * smooth(2.6, 0.6, palm.at[1] - level);
          land.uTouch.value[side].set(palm.at[0], 0, Math.min(palm.at[2], 0.4), low);
          if (palm.sure > 0.4) {
            hands.push({ key: `hand${side}`, at: palm.at, closed: palm.shown > 0.5 && !busy[side] ? palm.closed : 0 });
            limbs.push({ name: `arm${side}`, a: J[13 + side], b: palm.at, r: 0.075 * body.metre });
          }
          if (body.feet[side].sure > 0.5) limbs.push({ name: `leg${side}`, a: J[25 + side], b: body.feet[side].middle, r: 0.07 * body.metre });
        });
        if (body.head.sure > 0.5) limbs.push({ name: 'head', a: body.head.at, b: body.head.at, r: body.head.size * 1.15 });
      } else for (const touch of land.uTouch.value) touch.w *= Math.exp(-dt * 5);
      for (const phone of phones) limbs.push({ name: phone.id, a: phone.at, b: phone.at, r: 0.42 });
      if (mouse.pressed || mouse.closed) {
        mouse.closed = mouse.pressed ? 1 : 0;
        if (mouse.pressed && mouse.moon.held === null) moons.take(mouse);
        hands.push({ ...mouse });
      }

      const centre = body ? body.chest : orb.center.toArray();
      const events = moons.step(Math.min(dt, 0.04), {
        hands, limbs, cameraZ: CAMERA_Z, centre: [centre[0], clamp(centre[1], -0.5, 0.9), clamp(centre[2], -1, 1)],
        reach: body ? clamp(0.72 * body.metre, 2, 3.2) : 2.5, pace: 1 - 0.93 * slow, ground: (x, z) => level + heightAt(x, z, land.uLift.value),
      });
      for (const e of events) if (e.kind !== 'clack') wave([e.at[0], 0, e.at[2]], e.strength * (e.kind === 'land' ? 0.9 : 0.5), e.color);

      orb.tethers.forEach((t, i) => {
        if (t.ripple < ripples[i]) {
          wave(body ? body.chest : orb.center.toArray(), 1, t.color);
          moons.push(orb.center.toArray(), 0.8);
        }
        ripples[i] = t.ripple;
      });

      ages.forEach((age, i) => { land.uWave.value[i].z = ages[i] = age + dt; if (age > 6) land.uWave.value[i].w = 0; });
      const under = body ? body.chest : orb.center.toArray();
      const goal = body ? 1 : 0.55 * orb.core.orb;
      land.uFigure.value.set(under[0], Math.min(under[2], 0), land.uFigure.value.z + (goal - land.uFigure.value.z) * (1 - Math.exp(-dt * 3)));
      moons.list.forEach((m, i) => {
        bodies.uMoon.value[i].set(...m.p, m.gone > 0 ? 0 : m.r * smooth(0, 1, m.grown));
        bodies.uMoonTurn.value[i].set(...m.turn);
        bodies.uMoonColor.value[i].w = m.glow;
      });
    },
  };
}
