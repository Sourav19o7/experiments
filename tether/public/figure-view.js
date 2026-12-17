import * as THREE from 'three';
import { BONES, BONE_TEXELS } from './rig.js';
import { NOISE, ORB_RADIUS, pointMaterial, points } from './orb.js';

const TRAIL = 12;

const SKIN = /* glsl */ `
precision highp sampler2D;
uniform sampler2D uBones;
attribute vec4 bone, weight;
void pose(int lag, out vec3 p, out vec3 n, out float fade, out vec4 tint){
  vec4 x = vec4(0.0), y = vec4(0.0), z = vec4(0.0);
  tint = vec4(0.0);
  fade = 0.0;
  float total = max(0.001, dot(weight, vec4(1.0)));
  for (int i = 0; i < 4; i++) {
    float w = weight[i] / total;
    if (w < 0.004) continue;
    int row = int(bone[i] + 0.5) + lag * BONES;
    x += w * texelFetch(uBones, ivec2(0, row), 0);
    y += w * texelFetch(uBones, ivec2(1, row), 0);
    z += w * texelFetch(uBones, ivec2(2, row), 0);
    tint += w * texelFetch(uBones, ivec2(3, row), 0);
    fade += w * texelFetch(uBones, ivec2(4, row), 0).x;
  }
  vec4 rest = vec4(position, 1.0);
  p = vec3(dot(x, rest), dot(y, rest), dot(z, rest));
  n = normalize(vec3(dot(x.xyz, normal), dot(y.xyz, normal), dot(z.xyz, normal)) + 1e-7);
}`;

const LIGHT = /* glsl */ `
uniform float uMetre, uRipple;
uniform vec3 uBase, uSky, uCenter, uRippleColor;
const vec3 KEY = vec3(-0.5241, 0.6671, 0.5294);
const vec3 BACK = vec3(0.7448, 0.2979, -0.5971);
float wave(vec3 p){
  float gap = length(p - uCenter) / max(uMetre, 0.01) - uRipple * 1.15;
  return exp(-gap * gap * 70.0) * exp(-uRipple * 0.9);
}`;

const SURFACE_VERTEX = /* glsl */ `
attribute float relief, nearest;
flat varying float vNearest;
varying vec3 vPlace, vNormal, vRest;
varying vec4 vTint;
varying float vRelief;
${SKIN}
void main(){
  float fade;
  pose(0, vPlace, vNormal, fade, vTint);
  vRest = position;
  vRelief = relief;
  vNearest = nearest;
  gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
}`;

const SURFACE_FRAGMENT = /* glsl */ `
uniform float uSolid, uTime;
uniform vec3 uHeart, uGlowColor[2];
uniform vec4 uLine[LINES], uLineEnd[LINES], uGlow[2];
uniform float uShine[2];
flat varying float vNearest;
varying vec3 vPlace, vNormal, vRest;
varying vec4 vTint;
varying float vRelief;
${LIGHT}
vec3 surroundings(vec3 r){
  vec3 ground = mix(vec3(0.030, 0.032, 0.105), vec3(0.010, 0.010, 0.030), smoothstep(0.0, -0.8, r.y));
  vec3 space = mix(vec3(0.055, 0.050, 0.130), vec3(0.018, 0.020, 0.050), smoothstep(0.0, 0.9, r.y));
  vec3 color = mix(ground, space, smoothstep(-0.06, 0.06, r.y));
  color += vec3(0.30, 0.34, 0.62) * exp(-pow(r.y * 9.0, 2.0)) * 0.34;
  float key = dot(r, normalize(vec3(-0.62, 0.62, 0.48)));
  color += vec3(1.0, 0.94, 0.86) * (smoothstep(0.84, 1.0, key) * 0.34 + smoothstep(0.2, 1.0, key) * 0.11);
  float planet = dot(r, normalize(vec3(0.80, 0.30, 0.10)));
  color += vec3(0.62, 0.40, 1.0) * (smoothstep(0.78, 0.96, planet) * 0.50);
  return color;
}
void main(){
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(cameraPosition - vPlace);
  float facing = clamp(dot(n, eye), 0.0, 1.0);
  float bare = 1.0 - facing;
  float fresnel = 0.52 + 0.48 * bare * bare * bare * bare;
  float hollow = clamp(vRelief * 2.0, 0.0, 1.0);
  float raised = clamp(vRelief * 2.0 - 1.0, 0.0, 1.0);
  float shape = mix(0.06, 1.0, smoothstep(0.25, 1.0, hollow)) * (1.0 + 0.7 * raised);
  float key = max(0.0, dot(n, KEY));
  vec3 color = vec3(0.46, 0.48, 0.60) * (0.022 + 0.22 * key * key) * shape;
  color += surroundings(reflect(-eye, n)) * fresnel * shape * 0.85;
  color = 0.36 * (1.0 - exp(-color / 0.36));
  float rim = smoothstep(0.62, 0.96, bare);
  color += mix(vec3(0.26, 0.25, 0.28), uSky * 1.15, clamp(0.5 + 0.8 * dot(n, BACK), 0.0, 1.0)) * rim * 0.62;

  float soft = fwidth(vRest.x) + fwidth(vRest.y) + fwidth(vRest.z);
  float line = 0.0;
  vec3 ink = uSky;
  int first = int(vNearest + 0.5);
  if (first > 0) for (int i = max(0, first - 4); i < min(LINES, first + 3); i++) {
    vec3 a = uLine[i].xyz, way = uLineEnd[i].xyz - a, off = vRest - a;
    float t = clamp(dot(off, way) / dot(way, way), 0.0, 1.0);
    float gap = length(off - way * t);
    if (gap > 0.02) continue;
    int side = int(uLine[i].w + 0.5);
    float power = side < 2 ? uGlow[side].w : 0.0;
    float flow = 0.55 + 0.45 * sin((uLineEnd[i].w + t * 0.04) * 26.0 - uTime * 9.0);
    float bright = (0.42 + power * (0.8 + 1.6 * flow)) * (1.0 - smoothstep(0.0020, 0.0026 + soft * 0.7, gap)) + power * 0.22 * exp(-gap * gap * 14000.0);
    if (bright > line) { line = bright; if (side < 2) ink = mix(uSky, uGlowColor[side], clamp(power * 1.5, 0.0, 1.0)); }
  }
  float total = max(uGlow[0].w, uGlow[1].w);
  vec3 hot = uGlow[0].w > uGlow[1].w ? uGlowColor[0] : uGlowColor[1];
  float core = distance(vRest, uHeart);
  float ring = 1.0 - smoothstep(0.0016, 0.0022 + soft * 0.7, abs(core - 0.0165));
  float centre = 1.0 - smoothstep(0.0085, 0.0095 + soft, core);
  color *= 1.0 - 0.85 * clamp(line * 2.0 + (1.0 - smoothstep(0.018, 0.020, core)), 0.0, 1.0);
  color += mix(ink, vec3(1.0), 0.25) * line;
  color += mix(mix(uSky, hot, clamp(total * 1.5, 0.0, 1.0)), vec3(1.0), 0.45) * (ring * 0.55 + centre * 0.85) * (0.85 + 1.2 * total + 0.1 * sin(uTime * 2.0));
  for (int i = 0; i < 2; i++) {
    vec3 off = uGlow[i].xyz - vPlace;
    float d = dot(off, off) / (uMetre * uMetre);
    color += uGlowColor[i] * uGlow[i].w * uShine[i] * max(0.0, 0.2 + 0.8 * dot(n, normalize(off))) * 0.055 / (d + 0.045) * shape * 0.5;
  }
  color = mix(color, vTint.rgb * (0.10 + 0.9 * length(color)), clamp(vTint.a, 0.0, 1.0) * 0.75);
  color = mix(color, uRippleColor * 0.55, clamp(wave(vPlace) * 0.8, 0.0, 0.8));
  float near = smoothstep(0.4, 1.6, distance(cameraPosition, vPlace));
  float outline = clamp(dot(n, eye) / max(1e-4, 1.5 * fwidth(dot(n, eye))), 0.0, 1.0);
  float shown = uSolid * near * outline;
  gl_FragColor = vec4(color * shown, shown);
}`;

const CLOUD_VERTEX = /* glsl */ `
#define RADIUS ${ORB_RADIUS.toFixed(3)}
uniform float uTime, uScale, uForm, uEnergy, uSolid;
uniform vec3 uGlowColor[2];
uniform vec4 uGlow[2];
attribute vec4 seed;
attribute vec3 orbit;
varying vec3 vColor;
varying float vAlpha;
${NOISE}
${SKIN}
${LIGHT}
void main(){
  float loose = step(0.93, seed.x);
  vec3 p, n;
  float fade;
  vec4 tint;
  pose(int(loose * seed.y * float(TRAIL - 1)), p, n, fade, tint);
  vColor = vec3(0.0);
  vAlpha = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  float form = smoothstep(0.0, 1.0, clamp(uForm * 1.7 - seed.z * 0.7, 0.0, 1.0));
  if (fade * form < 0.004) return;
  bool bud = weight.y == 0.0 && bone.x > float(BONES) - 2.5;
  float skin = bud ? 1.0 : 1.0 - uSolid;

  p += n * loose * uMetre * (0.004 + 0.05 * seed.w * seed.w * seed.w);
  p += loose * uMetre * 0.016 * vec3(snoise(p * 1.4 + uTime * 0.3), snoise(p.yzx * 1.4 - uTime * 0.25), 0.0);
  float pulse = wave(p);
  p += n * pulse * uMetre * 0.03;

  float flight = sin(form * 3.14159);
  p = mix(uCenter + orbit * RADIUS * (0.96 + 0.1 * seed.y), p, form);
  p += flight * 0.75 * vec3(snoise(orbit * 1.7 + uTime * 0.2), snoise(orbit.yzx * 1.7), snoise(orbit.zxy * 1.7));

  vec4 mv = viewMatrix * vec4(p, 1.0);
  float facing = dot(n, normalize(cameraPosition - p));
  float edge = pow(1.0 - clamp(facing, 0.0, 1.0), 2.2);
  float key = max(0.0, dot(n, KEY));
  float crowd = clamp(uMetre / 7.0, 0.42, 1.0);
  float light = mix(0.22, (0.07 + 0.42 * key * key + 0.26 * edge) * smoothstep(0.0, 0.16, facing) * crowd, form) * skin;
  vAlpha = light * (0.8 + 0.2 * seed.z);
  vAlpha = mix(vAlpha, 0.03 + 0.20 * uEnergy, loose * form);
  float near = -mv.z;
  vAlpha = (vAlpha + pulse * 0.45 + flight * 0.08) * fade * smoothstep(0.0, 0.12, form) * smoothstep(0.4, 1.6, near);
  vColor = mix(mix(uBase, uSky * 1.3, form * 0.6), tint.rgb * 1.3, clamp(tint.a, 0.0, 1.0)) * (1.0 + max(0.0, tint.a - 1.0) * 2.0);
  vColor = mix(vColor, uRippleColor * 1.7, clamp(pulse, 0.0, 0.85));
  for (int i = 0; i < 2; i++) {
    vec3 off = (uGlow[i].xyz - p) / uMetre;
    float lit = uGlow[i].w * exp(-dot(off, off) * 22.0);
    vColor = mix(vColor, uGlowColor[i] * 1.6, clamp(lit, 0.0, 0.9));
    vAlpha += lit * loose * 0.35 * fade;
  }
  vAlpha *= skin;
  gl_Position = projectionMatrix * mv;
  float close_ = clamp(sqrt(uMetre / 2.6), 0.75, 1.5);
  gl_PointSize = clamp(uScale * close_ * (0.0062 + 0.004 * seed.w * seed.w * seed.w) / near, 1.0, 11.0);
}`;

function ballSpot(i, count) {
  const y = 1 - (2 * (i + 0.5)) / count;
  const r = Math.sqrt(1 - y * y);
  const turn = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(turn) * r, y, Math.sin(turn) * r];
}

const skinned = ({ position, normal, bone, weight }) => {
  const geometry = points({ position: [position, 3], normal: [normal, 3], bone: [bone, 4] });
  geometry.setAttribute('weight', new THREE.BufferAttribute(weight, 4, true));
  return geometry;
};

function cloudGeometry(cloud) {
  const count = cloud.position.length / 3;
  const orbit = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    orbit.set(ballSpot(i, count), i * 3);
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const geometry = skinned(cloud);
  geometry.setAttribute('orbit', new THREE.BufferAttribute(orbit, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  return geometry;
}

function lineUniforms(lines) {
  const [start, end] = [[], []];
  for (const { kind, points: spots } of lines) {
    spots.slice(1).forEach((to, i) => {
      start.push(new THREE.Vector4(...spots[i], kind));
      end.push(new THREE.Vector4(...to, i * 0.04));
    });
  }
  return { uLine: { value: start }, uLineEnd: { value: end } };
}

// The line segment nearest to each corner, plus one, so a pixel only measures the few around it. Zero means none is close.
function nearestLines({ position }, { uLine, uLineEnd }) {
  const nearest = new Float32Array(position.length / 3);
  const spot = new THREE.Vector3();
  const segment = new THREE.Line3();
  const closest = new THREE.Vector3();
  for (let v = 0; v < nearest.length; v++) {
    spot.fromArray(position, v * 3);
    let gap = 0.035;
    uLine.value.forEach((a, i) => {
      segment.start.copy(a);
      segment.end.copy(uLineEnd.value[i]);
      const d = segment.closestPointToPoint(spot, true, closest).distanceTo(spot);
      if (d < gap) { gap = d; nearest[v] = i + 1; }
    });
  }
  return nearest;
}

export function createFigureView(orb, { form: body, mesh, cloud }) {
  const frameLength = BONES.length * BONE_TEXELS * 4;
  const history = new Float32Array(frameLength * TRAIL);
  const bones = new THREE.DataTexture(history, BONE_TEXELS, BONES.length * TRAIL, THREE.RGBAFormat, THREE.FloatType);
  const uniforms = {
    uTime: orb.shared.uTime, uScale: orb.shared.uScale, uBase: orb.shared.uBase, uCenter: { value: orb.center },
    uSky: { value: new THREE.Color('#8fa2ff') }, uBones: { value: bones }, uHeart: { value: new THREE.Vector3(...body.heart) },
    uForm: { value: 0 }, uSolid: { value: 0 }, uEnergy: { value: 0 }, uMetre: { value: 1 },
    uGlow: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uGlowColor: { value: [new THREE.Color(), new THREE.Color()] }, uShine: { value: [1, 1] },
    uRipple: { value: 9 }, uRippleColor: { value: new THREE.Color() }, ...lineUniforms(body.lines),
  };
  const defines = { BONES: BONES.length, TRAIL, LINES: uniforms.uLine.value.length };
  const geometry = skinned(mesh);
  geometry.setAttribute('relief', new THREE.BufferAttribute(mesh.relief, 1, true));
  geometry.setAttribute('nearest', new THREE.BufferAttribute(nearestLines(mesh, uniforms), 1));
  geometry.setIndex(new THREE.BufferAttribute(mesh.index, 1));
  const surface = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: SURFACE_VERTEX, fragmentShader: SURFACE_FRAGMENT, uniforms, defines, transparent: true, depthWrite: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }));
  const dust = new THREE.Points(cloudGeometry(cloud), pointMaterial(CLOUD_VERTEX, uniforms, defines, true));
  const group = new THREE.Group();
  [surface, dust].forEach((object, i) => {
    object.frustumCulled = false;
    object.renderOrder = 1 + i;
    group.add(object);
  });
  group.visible = false;
  orb.scene.add(group);

  let form = 0;
  let trailed = 0;
  return {
    get form() { return form; },
    frame(dt, figure, glows = []) {
      const goal = figure?.visible ? 1 : 0;
      form = THREE.MathUtils.clamp(form + (goal ? dt / 0.9 : -dt / 1.1), 0, 1);
      group.visible = form > 0;
      const eased = THREE.MathUtils.smoothstep(form, 0.05, 0.6);
      orb.core.orb = 1 - eased;
      if (!form) { orb.core.at.set(0, 0, 0); return; }
      if (goal) orb.core.at.fromArray(figure.chest).multiplyScalar(eased);
      if (figure) {
        trailed += dt;
        if (trailed > 1 / 70) {
          history.copyWithin(frameLength, 0, frameLength * (TRAIL - 1));
          trailed = 0;
        }
        history.set(figure.bones);
        bones.needsUpdate = true;
        uniforms.uMetre.value = figure.metre;
        uniforms.uEnergy.value = figure.energy;
      }
      uniforms.uGlow.value.forEach((glow, i) => {
        const { at = [glow.x, glow.y, glow.z], color, strength = 0, shine } = glows[i] ?? {};
        glow.set(...at, glow.w + (strength - glow.w) * (1 - Math.exp(-dt * (strength > glow.w ? 14 : 5))));
        if (!color) return;
        uniforms.uGlowColor.value[i].set(color);
        uniforms.uShine.value[i] = shine ?? 1;
      });
      uniforms.uForm.value = form;
      uniforms.uSolid.value = THREE.MathUtils.smoothstep(form, 0.72, 1);
      surface.visible = uniforms.uSolid.value > 0;
      if (uniforms.uSolid.value >= 1) dust.geometry.setDrawRange(body.layout.points, Infinity);
      else dust.geometry.setDrawRange(0, Infinity);
      surface.material.depthWrite = form > 0.93;
      const newest = orb.tethers.reduce((a, b) => (a.ripple < b.ripple ? a : b));
      uniforms.uRipple.value = newest.ripple;
      uniforms.uRippleColor.value.copy(newest.color);
    },
  };
}
