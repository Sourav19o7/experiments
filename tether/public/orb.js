import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const ORB_RADIUS = 1.2;
export const IVORY = '#f3ead9';
export const DEVICE_COLORS = ['#ff6a2b', '#2fd4ff', '#b4f03a', '#ff4d97', '#ffc933', '#9d7bff'];
export const AIRPODS_COLOR = '#dfe9ff';

const NODES = 24;
const MAX_STEP = 1 / 120;

export const NOISE = /* glsl */ `
vec4 permute(vec4 x){ return mod(((x*34.0)+10.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = 0.142857142857 * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
vec3 swirl(vec3 p){
  vec3 grad = vec3(
    snoise(p + vec3(0.1,0,0)) - snoise(p - vec3(0.1,0,0)),
    snoise(p + vec3(0,0.1,0)) - snoise(p - vec3(0,0.1,0)),
    snoise(p + vec3(0,0,0.1)) - snoise(p - vec3(0,0,0.1))) * 5.0;
  return cross(grad, normalize(p + 1e-4));
}`;

const SHELL_VERTEX = /* glsl */ `
#define RADIUS ${ORB_RADIUS.toFixed(3)}
uniform float uTime, uEnergy, uScale, uSwell, uPresence;
uniform mat3 uSpin;
uniform vec3 uCenter, uBase;
uniform vec4 uAxis[TETHERS];
uniform vec3 uColor[TETHERS];
uniform float uRipple[TETHERS];
attribute vec4 seed;
varying vec3 vColor;
varying float vAlpha;
${NOISE}
void main(){
  vec3 n = uSpin * position;
  vec3 q = position * 1.15 + vec3(0.0, uTime * 0.05, uTime * 0.07);
  n = normalize(n + uSpin * swirl(q) * (0.10 + 0.10 * uEnergy));
  float wide = snoise(n * 1.35 + vec3(uTime * 0.16));
  float fine = snoise(n * 4.2 - vec3(uTime * 0.28));
  float r = RADIUS * uSwell * (1.0 + 0.075 * wide + (0.022 + 0.09 * uEnergy) * fine);
  float halo = step(0.90, seed.x);
  float core = step(seed.x, 0.16);
  r *= 1.0 + halo * (0.03 + 0.55 * seed.y * seed.y * seed.y);
  r *= mix(1.0, 0.25 + 0.7 * sqrt(seed.y), core);
  vec3 p = n * r;
  vec3 color = uBase * mix(0.72, 1.12, smoothstep(-0.8, 0.8, wide));
  float light = 0.0;
  for (int i = 0; i < TETHERS; i++) {
    float s = uAxis[i].w;
    if (s < 0.001) continue;
    vec3 a = uAxis[i].xyz;
    float c = dot(n, a);
    float near = pow(max(c, 0.0), 11.0) * s;
    float broad = smoothstep(0.1, 1.0, c) * s;
    p += a * near * near * RADIUS * 0.85;
    vec3 side = p - a * dot(p, a);
    p -= side * near * 0.62;
    color = mix(color, uColor[i] * 1.25, clamp(broad * 0.95, 0.0, 1.0));
    light += near * 0.5;
    float angle = acos(clamp(c, -1.0, 1.0));
    float age = uRipple[i];
    float wave = exp(-pow(angle - age * 2.6, 2.0) * 16.0) * exp(-age * 1.3);
    p += n * wave * 0.24;
    color = mix(color, uColor[i] * 1.6, clamp(wave, 0.0, 1.0));
    light += wave * 1.6;
  }
  vec4 mv = viewMatrix * vec4(p + uCenter, 1.0);
  vec3 vn = normalize(mat3(viewMatrix) * n);
  float facing = abs(dot(vn, normalize(-mv.xyz)));
  float rim = pow(1.0 - facing, 1.7);
  vAlpha = (0.13 + 0.62 * rim) * mix(1.0, 0.45, halo) * mix(1.0, 0.5, core) * (0.55 + 0.45 * seed.z) + light * 0.22;
  vAlpha *= 0.75 + 0.35 * smoothstep(-0.5, 0.6, fine);
  vAlpha *= uPresence;
  vColor = color;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * (0.0085 + 0.011 * seed.w * seed.w * seed.w) / -mv.z, 1.0, 14.0);
}`;

const TETHER_VERTEX = /* glsl */ `
#define RADIUS ${ORB_RADIUS.toFixed(3)}
uniform sampler2D uNodes;
uniform float uTime, uScale, uCore;
uniform vec3 uBase;
uniform vec3 uColor[TETHERS];
uniform vec4 uBody[TETHERS];
uniform vec4 uGhost[TETHERS];
uniform vec4 uGhostTurn[TETHERS];
uniform float uPulseOut[TETHERS];
uniform float uPulseIn[TETHERS];
uniform float uWeight[TETHERS];
attribute vec4 seed;
attribute vec3 ghost;
attribute float tether;
attribute float role;
varying vec3 vColor;
varying float vAlpha;
${NOISE}
vec3 node(int row, int i){ return texelFetch(uNodes, ivec2(clamp(i, 0, NODES - 1), row), 0).xyz; }
vec3 spline(int row, float t){
  float x = t * float(NODES - 1);
  int i = int(floor(x));
  float f = x - float(i);
  vec3 a = node(row, i - 1), b = node(row, i), c = node(row, i + 1), d = node(row, i + 2);
  return 0.5 * ((2.0*b) + (c - a)*f + (2.0*a - 5.0*b + 4.0*c - d)*f*f + (3.0*b - a - 3.0*c + d)*f*f*f);
}
vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  int row = int(tether + 0.5);
  vec4 body = uBody[row];
  float reach = body.x, width = body.y, energy = body.z, len = body.w;
  vColor = vec3(0.0);
  vAlpha = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  if (reach < 0.01) return;

  vec3 p;
  float alpha, t, heat = 0.0, size = 0.0085 + 0.010 * seed.w * seed.w;
  if (role > 0.5) {
    float scale = uGhost[row].w;
    if (scale < 0.001) return;
    t = 1.0;
    vec3 g = ghost * (1.0 + 0.05 * snoise(ghost * 3.0 + uTime * 0.5));
    g += normalize(ghost + 1e-4) * step(0.88, seed.x) * seed.y * 0.30;
    p = uGhost[row].xyz + turn(uGhostTurn[row], g) * scale;
    alpha = 0.34 * smoothstep(0.85, 1.0, reach);
    heat = exp(-pow(uPulseIn[row], 2.0) * 40.0) + exp(-pow(uPulseOut[row] - 1.0, 2.0) * 40.0);
  } else {
    float way = seed.w > 0.42 ? 1.0 : -1.0;
    t = fract(seed.x + way * uTime * (0.035 + 0.085 * seed.y) * (1.0 + energy));
    if (t > reach) return;
    vec3 c = spline(row, t);
    vec3 ahead = spline(row, min(t + 0.02, 1.0)) - spline(row, max(t - 0.02, 0.0));
    vec3 tangent = normalize(ahead + 1e-5);
    vec3 side = normalize(cross(tangent, vec3(0.13, 0.21, 1.0)));
    vec3 up = cross(side, tangent);
    float along = t * len;
    float neck = RADIUS * uCore * 0.40 * exp(-along * 2.3);
    float pulse = exp(-pow((t - uPulseOut[row]) * 9.0, 2.0)) + exp(-pow((t - (1.0 - uPulseIn[row])) * 9.0, 2.0));
    float radius = neck + width * (0.55 + 0.45 * sin(t * 3.14159)) * (1.0 + pulse * 1.6);
    float strand = floor(seed.z * 15.0);
    float spread = fract(sin(strand * 12.9898) * 43758.5453);
    float loose = step(0.80, fract(seed.z * 15.0));
    float angle = strand * 0.41888 + along * (1.1 + 0.8 * spread) + uTime * (0.25 + 0.3 * spread);
    float rad = radius * mix(0.35 + 0.75 * spread, 2.3 * seed.y * seed.y, loose);
    angle += loose * seed.x * 40.0;
    p = c + (side * cos(angle) + up * sin(angle)) * rad;
    float middle = sin(t * 3.14159) * smoothstep(0.1, 1.1, along);
    p += vec3(snoise(vec3(along * 0.9, strand, uTime * 0.6)), snoise(vec3(strand, along * 0.9, uTime * 0.6)), 0.0) * middle * (0.025 + 0.12 * energy);
    heat = pulse * smoothstep(0.1, 0.9, along);
    alpha = mix(0.42, 0.17, loose) * smoothstep(0.08, 0.75, along);
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float nearFade = smoothstep(0.5, 1.8, -mv.z);
  vColor = mix(uBase, uColor[row] * 1.2, smoothstep(0.02, 0.42, t)) * (1.0 + heat * 1.6);
  vAlpha = (alpha + heat * 0.35) * nearFade * uWeight[row];
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * size * (1.0 + heat * 0.7) / -mv.z, 1.0, 16.0);
}`;

const POINT_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, d) * vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

const linear = (hex) => new THREE.Color(hex);

export function pointMaterial(vertexShader, uniforms, defines, depthTest = false) {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader: POINT_FRAGMENT, uniforms, defines,
    transparent: true, depthTest, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
}

function shellGeometry(count) {
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    position.set([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r], i * 3);
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  return points({ position: [position, 3], seed: [seed, 4] });
}

const SLAB = [0.36, 0.75, 0.045];

function slabPoint() {
  const [w, h, d] = SLAB;
  const corner = 0.13;
  for (;;) {
    const onEdge = Math.random() < 0.42;
    let x = (Math.random() * 2 - 1) * w;
    let y = (Math.random() * 2 - 1) * h;
    const z = (onEdge ? Math.random() * 2 - 1 : Math.sign(Math.random() - 0.5)) * d;
    if (onEdge) {
      if (Math.random() < w / (w + h)) y = Math.sign(y) * h;
      else x = Math.sign(x) * w;
    }
    const dx = Math.abs(x) - (w - corner);
    const dy = Math.abs(y) - (h - corner);
    if (dx > 0 && dy > 0) {
      const len = Math.hypot(dx, dy);
      if (!onEdge && len > corner) continue;
      if (onEdge) {
        x = Math.sign(x) * (w - corner + (dx / len) * corner);
        y = Math.sign(y) * (h - corner + (dy / len) * corner);
      }
    }
    return [x, y, z];
  }
}

function tetherGeometry(tethers, perTether, ghostShare) {
  const count = tethers * perTether;
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const ghost = new Float32Array(count * 3);
  const tether = new Float32Array(count);
  const role = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    tether[i] = Math.floor(i / perTether);
    if ((i % perTether) / perTether < ghostShare) {
      role[i] = 1;
      ghost.set(slabPoint(), i * 3);
    }
  }
  return points({
    position: [position, 3], seed: [seed, 4], ghost: [ghost, 3], tether: [tether, 1], role: [role, 1],
  });
}

export function points(attributes) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, [array, size]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  return geometry;
}

class Tether {
  constructor() {
    this.target = new THREE.Vector3(0, 0, 3);
    this.color = linear(DEVICE_COLORS[0]);
    this.turn = new THREE.Quaternion();
    this.connected = false;
    this.closeness = 0.4;
    this.energy = 0;
    this.width = 0.05;
    this.weight = 1;
    this.ghostSize = 0;
    this.reach = 0;
    this.reachSpeed = 0;
    this.end = this.target.clone();
    this.axis = new THREE.Vector3(0, 0, 1);
    this.push = new THREE.Vector3();
    this.nodes = Array.from({ length: NODES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() }));
    this.pulseOut = 9;
    this.pulseIn = 9;
    this.ripple = 9;
  }

  place(target) {
    this.target.copy(target);
    this.end.copy(target);
    this.nodes.forEach((n, i) => { n.p.copy(target).multiplyScalar(i / (NODES - 1)); n.v.set(0, 0, 0); });
  }

  sendPulse() { this.pulseOut = 0; }
  receivePulse() { this.pulseIn = 0; }

  step(dt, center, core) {
    const goal = this.connected ? 1 : 0;
    this.reachSpeed += ((goal - this.reach) * (goal ? 22 : 60) - this.reachSpeed * (goal ? 8 : 9)) * dt;
    this.reach = THREE.MathUtils.clamp(this.reach + this.reachSpeed * dt, 0, 1);
    this.end.lerp(this.target, 1 - Math.exp(-dt * 13));
    this.axis.copy(this.nodes[3].p).sub(center);
    if (this.axis.lengthSq() < 1e-6) this.axis.copy(this.end).sub(center);
    this.axis.normalize();

    const toEnd = scratchA.copy(this.end).sub(center).normalize();
    const start = scratchB.copy(center).addScaledVector(toEnd, ORB_RADIUS * 0.82 * core);
    const last = NODES - 1;
    for (let i = 0; i <= last; i++) {
      const u = i / last;
      const { p, v } = this.nodes[i];
      const rest = scratchC.lerpVectors(start, this.end, u);
      if (i === 0 || i === last) { p.copy(rest); v.set(0, 0, 0); continue; }
      const slack = Math.sin(u * Math.PI);
      const stiffness = 260 - 205 * slack + 320 * (1 - core);
      const bend = scratchD.copy(this.nodes[i - 1].p).add(this.nodes[i + 1].p).multiplyScalar(0.5).sub(p);
      rest.sub(p).multiplyScalar(stiffness).addScaledVector(bend, 900).addScaledVector(this.push, slack);
      v.addScaledVector(rest, dt).multiplyScalar(Math.exp(-dt * 6.5));
      p.addScaledVector(v, dt);
    }

    const before = this.pulseIn;
    this.pulseOut = Math.min(9, this.pulseOut + dt * 1.9);
    this.pulseIn = Math.min(9, this.pulseIn + dt * 1.9);
    this.ripple = Math.min(9, this.ripple + dt);
    if (before < 1 && this.pulseIn >= 1) this.ripple = 0;
  }
}

const scratchA = new THREE.Vector3();
const scratchB = new THREE.Vector3();
const scratchC = new THREE.Vector3();
const scratchD = new THREE.Vector3();

export function createOrb({ canvas, tethers: count, shell, perTether, ghostShare = 0, base = IVORY, cameraZ = 7, fov = 40, maxRatio = 2, bloom = 0.55, far = 60 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, far);
  camera.position.z = cameraZ;

  const tethers = Array.from({ length: count }, () => new Tether());
  const nodeData = new Float32Array(NODES * count * 4);
  const nodeTexture = new THREE.DataTexture(nodeData, NODES, count, THREE.RGBAFormat, THREE.FloatType);
  const defines = { TETHERS: count, NODES };
  const vec4s = () => Array.from({ length: count }, () => new THREE.Vector4());
  const shared = {
    uTime: { value: 0 }, uScale: { value: 1 }, uBase: { value: linear(base) },
    uColor: { value: tethers.map((t) => t.color) },
  };
  const shellUniforms = {
    ...shared, uEnergy: { value: 0 }, uSwell: { value: 1 }, uPresence: { value: 1 }, uSpin: { value: new THREE.Matrix3() },
    uCenter: { value: new THREE.Vector3() }, uAxis: { value: vec4s() }, uRipple: { value: new Array(count).fill(9) },
  };
  const tetherUniforms = {
    ...shared, uNodes: { value: nodeTexture }, uBody: { value: vec4s() }, uGhost: { value: vec4s() },
    uGhostTurn: { value: tethers.map((t) => t.turn) },
    uPulseOut: { value: new Array(count).fill(9) }, uPulseIn: { value: new Array(count).fill(9) },
    uWeight: { value: new Array(count).fill(1) }, uCore: { value: 1 },
  };
  const [shellPoints] = [
    [shellGeometry(shell), SHELL_VERTEX, shellUniforms],
    [tetherGeometry(count, perTether, ghostShare), TETHER_VERTEX, tetherUniforms],
  ].map(([geometry, vertex, uniforms]) => {
    const mesh = new THREE.Points(geometry, pointMaterial(vertex, uniforms, defines));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  const composer = new EffectComposer(renderer);
  const glow = new UnrealBloomPass(new THREE.Vector2(1, 1), bloom, 0.42, 0.16);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(glow);
  const output = new OutputPass();
  // A grain of noise under one colour step hides the rings that dark glows otherwise show on screen.
  output.material.fragmentShader = output.material.fragmentShader.replace(/}\s*$/, `
    vec2 cell = fract(gl_FragCoord.xy * vec2(0.1031, 0.1030));
    cell += dot(cell, cell.yx + 33.33);
    gl_FragColor.rgb += (fract((cell.x + cell.y) * cell.x * 57.0) - 0.5) / 160.0;
  }`);
  composer.addPass(output);

  const view = { halfWidth: 1, halfHeight: 1 };
  let ratio = Math.min(window.devicePixelRatio || 1, maxRatio);
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Narrow screens keep the whole orb in frame by widening the vertical field of view.
    camera.fov = w < h ? 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(1.7, 0.8 * h / w))) : fov;
    camera.updateProjectionMatrix();
    view.halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * cameraZ;
    view.halfWidth = view.halfHeight * camera.aspect;
    shared.uScale.value = (h * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const gaze = new THREE.Euler();
  const gazeGoal = { yaw: 0, pitch: 0, roll: 0 };
  const spin = new THREE.Matrix4();
  const center = shellUniforms.uCenter.value;
  const centerSpeed = new THREE.Vector3();
  const shove = new THREE.Vector3();
  const core = { at: new THREE.Vector3(), orb: 1, pace: 1 };
  let coreSize = 1;
  let idle = 0;
  let slow = 0;

  function watchFrameRate(dt) {
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      resize();
    }
  }

  // Drawing shares the GPU with the body tracker, so a starved tracker is a reason to draw fewer pixels.
  function lighten(least) {
    if (ratio <= least) return false;
    ratio = Math.max(least, ratio - 0.25);
    resize();
    return true;
  }

  function frame(dt, energy = 0) {
    watchFrameRate(dt);
    dt = Math.min(dt, 0.05);
    shared.uTime.value += dt * core.pace;
    const ease = 1 - Math.exp(-dt * 9);
    let pullStrength = 0;
    scratchA.set(0, 0, 0);
    for (const t of tethers) {
      if (t.reach < 0.02) continue;
      const pull = t.reach * t.weight * (0.35 + 0.65 * t.closeness);
      scratchA.addScaledVector(t.axis, pull * 0.16);
      pullStrength += pull * t.closeness;
    }
    scratchA.multiplyScalar(core.orb).add(core.at);
    centerSpeed.addScaledVector(scratchA.sub(center), 42 * dt).addScaledVector(shove, dt).multiplyScalar(Math.exp(-dt * 7));
    center.addScaledVector(centerSpeed, dt).lerp(core.at, (1 - core.orb) * (1 - Math.exp(-dt * 30)));

    coreSize += (0.1 + 0.9 * core.orb - coreSize) * ease;
    tetherUniforms.uCore.value = coreSize;
    const steps = Math.ceil(dt / MAX_STEP);
    for (const t of tethers) for (let s = 0; s < steps; s++) t.step(dt / steps, center, coreSize);

    const u = shellUniforms;
    u.uPresence.value = core.orb;
    shellPoints.visible = core.orb > 0.004;
    u.uEnergy.value += (Math.min(1, energy) - u.uEnergy.value) * ease;
    const breath = 1 + 0.018 * Math.sin(shared.uTime.value * 0.9);
    u.uSwell.value += (breath * (1 + 0.1 * Math.min(1, pullStrength)) - u.uSwell.value) * ease;
    idle += dt * 0.07;
    gaze.x += (gazeGoal.pitch - gaze.x) * ease;
    gaze.y += (gazeGoal.yaw - gaze.y) * ease;
    gaze.z += (gazeGoal.roll - gaze.z) * ease;
    u.uSpin.value.setFromMatrix4(spin.makeRotationFromEuler(scratchEuler.set(gaze.x, gaze.y + idle, gaze.z)));

    tethers.forEach((t, row) => {
      let length = 0;
      t.nodes.forEach(({ p }, i) => {
        nodeData.set([p.x, p.y, p.z, 1], (row * NODES + i) * 4);
        if (i) length += p.distanceTo(t.nodes[i - 1].p);
      });
      u.uAxis.value[row].set(t.axis.x, t.axis.y, t.axis.z, t.reach * (0.45 + 0.55 * t.closeness) * t.weight);
      u.uRipple.value[row] = t.ripple;
      tetherUniforms.uBody.value[row].set(t.reach, t.width * (0.45 + 1.5 * t.closeness), t.energy, length);
      tetherUniforms.uGhost.value[row].set(t.end.x, t.end.y, t.end.z, t.ghostSize * t.reach);
      tetherUniforms.uPulseOut.value[row] = t.pulseOut;
      tetherUniforms.uPulseIn.value[row] = t.pulseIn;
      tetherUniforms.uWeight.value[row] = t.weight;
    });
    nodeTexture.needsUpdate = true;
    composer.render(dt);
  }

  return { tethers, scene, renderer, shared, center, core, camera, view, gaze: gazeGoal, shove, frame, lighten, setBase: (hex) => shared.uBase.value.set(hex), ripple: (t) => { t.ripple = 0; } };
}

const scratchEuler = new THREE.Euler();
