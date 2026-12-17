import { BONE, BONES } from './rig.js';

const BUD_BONES = [BONE.bud0, BONE.bud1];

function sections(buffer, { vertices, triangles, points }) {
  let at = 0;
  const take = (Type, count) => {
    const part = new Type(buffer, at, count);
    at += part.byteLength;
    return part;
  };
  return {
    position: take(Float32Array, vertices * 3), normal: take(Float32Array, vertices * 3),
    bone: take(Uint8Array, vertices * 4), weight: take(Uint8Array, vertices * 4), relief: take(Uint8Array, vertices + ((4 - (vertices % 4)) % 4)),
    pointTriangle: take(Uint32Array, points), index: take(Uint16Array, triangles * 3), pointShare: take(Uint8Array, points * 2),
  };
}

function scatter({ position, normal, bone, weight, index, pointTriangle, pointShare }, spare) {
  const count = pointTriangle.length;
  const out = {
    position: new Float32Array((count + spare) * 3), normal: new Float32Array((count + spare) * 3),
    bone: new Uint8Array((count + spare) * 4), weight: new Uint8Array((count + spare) * 4),
  };
  const pull = new Float32Array(BONES.length);
  for (let i = 0; i < count; i++) {
    const corners = [0, 1, 2].map((k) => index[pointTriangle[i] * 3 + k]);
    const a = pointShare[i * 2] / 255;
    const b = pointShare[i * 2 + 1] / 255;
    const share = [a, b, 1 - a - b];
    pull.fill(0);
    for (let c = 0; c < 3; c++) {
      const v = corners[c];
      for (let k = 0; k < 3; k++) {
        out.position[i * 3 + k] += position[v * 3 + k] * share[c];
        out.normal[i * 3 + k] += normal[v * 3 + k] * share[c];
      }
      for (let k = 0; k < 4; k++) pull[bone[v * 4 + k]] += weight[v * 4 + k] * share[c];
    }
    for (let k = 0; k < 4; k++) {
      let top = 0;
      for (let j = 1; j < pull.length; j++) if (pull[j] > pull[top]) top = j;
      out.bone[i * 4 + k] = top;
      out.weight[i * 4 + k] = pull[top];
      pull[top] = 0;
    }
  }
  return out;
}

function addBuds(cloud, from, count, face) {
  for (let i = 0; i < count; i++) {
    const side = i % 2;
    const ear = face[side ? 234 : 454];
    const outward = Math.sign(ear[0]);
    const y = Math.random() * 2 - 1;
    const turn = Math.random() * Math.PI * 2;
    const ring = Math.sqrt(1 - y * y);
    const n = [Math.cos(turn) * ring, y, Math.sin(turn) * ring];
    const stem = Math.random() < 0.5 ? Math.random() * 0.024 : 0;
    const size = stem ? 0.0035 : 0.0085;
    const at = from + i;
    cloud.position.set([ear[0] + outward * 0.006 + n[0] * size, ear[1] - 0.004 - stem + n[1] * size, ear[2] - 0.008 + n[2] * size], at * 3);
    cloud.normal.set(n, at * 3);
    cloud.bone[at * 4] = BUD_BONES[side];
    cloud.weight[at * 4] = 255;
  }
}

const BUD_POINTS = 1400;

export async function loadBodySkin() {
  const [form, buffer] = await Promise.all([
    fetch('/body.json').then((r) => r.json()), fetch('/body.bin').then((r) => r.arrayBuffer()),
  ]);
  const mesh = sections(buffer, form.layout);
  const cloud = scatter(mesh, BUD_POINTS);
  addBuds(cloud, form.layout.points, BUD_POINTS, form.face);
  return { form, mesh, cloud };
}
