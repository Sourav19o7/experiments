import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BONE } from '../public/rig.js';

const [source, target] = process.argv.slice(2);
if (!target) throw new Error('usage: node tools/make-body.mjs <folder with the MakeHuman files> <output folder>');
const read = (name) => readFileSync(join(source, name), 'utf8');
const SCALE = 0.1;
const POINTS_PER_AREA = 78000;
const MIX = {
  'caucasian-male-young': 0.26, 'african-male-young': 0.26, 'asian-male-young': 0.26,
  'caucasian-female-young': 0.074, 'african-female-young': 0.073, 'asian-female-young': 0.073,
  'universal-male-young-maxmuscle-averageweight': 0.7, 'universal-female-young-maxmuscle-averageweight': 0.12,
  'male-young-maxmuscle-averageweight-idealproportions': 0.72, 'female-young-maxmuscle-averageweight-idealproportions': 0.16,
};

const vertices = [];
const faces = {};
let group;
for (const line of read('base.obj').split('\n')) {
  const [kind, ...rest] = line.trim().split(/\s+/);
  if (kind === 'v') vertices.push(rest.map(Number));
  else if (kind === 'g') faces[group = rest[0]] = [];
  else if (kind === 'f') faces[group].push(rest.map((r) => parseInt(r, 10) - 1));
}
for (const [name, amount] of Object.entries(MIX)) {
  for (const line of read(`${name}.target`).split('\n')) {
    if (!line || line[0] === '#') continue;
    const [i, ...shift] = line.trim().split(/\s+/).map(Number);
    shift.forEach((v, k) => { vertices[i][k] += v * amount; });
  }
}
for (const v of vertices) v.forEach((c, k) => { v[k] = c * SCALE; });

// The mannequin has a plain chest: fine detail there is relaxed into the skin around it.
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const beside = new Map();
for (const q of faces.body) q.forEach((v, i) => beside.set(v, (beside.get(v) ?? new Set()).add(q[(i + 1) % q.length]).add(q[(i + q.length - 1) % q.length])));
const chest = [...beside.keys()].filter((v) => { const [x, y, z] = vertices[v]; return Math.abs(x) < 0.165 && y > 0.27 && y < 0.47 && z > 0.03; });
const crowded = chest.filter((v) => [...beside.get(v)].every((n) => gap(vertices[n], vertices[v]) < 0.006));
const detail = chest.filter((v) => crowded.some((c) => gap(vertices[c], vertices[v]) < 0.028));
function relax(list, passes) {
  for (let pass = 0; pass < passes; pass++) {
    const moved = list.map((v) => { const near = [...beside.get(v)]; return [0, 1, 2].map((k) => near.reduce((s, n) => s + vertices[n][k], 0) / near.length); });
    list.forEach((v, i) => { vertices[v] = moved[i].map((c, k) => c * 0.6 + vertices[v][k] * 0.4); });
  }
}
relax(detail, 900);
relax(chest, 25);
console.log('relaxed', crowded.length, detail.length, chest.length);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((c) => c / n); };
const smooth = (lo, hi, v) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

const skeleton = JSON.parse(read('default.mhskel'));
const joint = (id) => [0, 1, 2].map((k) => skeleton.joints[id].reduce((s, i) => s + vertices[i][k], 0) / skeleton.joints[id].length);
const ends = Object.fromEntries(Object.entries(skeleton.bones).map(([name, b]) => [name, { head: joint(b.head), tail: joint(b.tail) }]));

// The figure is a mirror image, so the person's left (side 0) is the body on the viewer's left.
const sideOf = (name) => (name.endsWith('.R') ? 0 : 1);
function boneFor(name) {
  const base = name.replace(/\.[LR]$/, '');
  const side = sideOf(name);
  const on = (bone) => BONE[bone + side];
  const finger = base.match(/^finger(\d)-(\d)$/);
  if (finger) return BONE[`finger${side}${finger[1] - 1}${finger[2] - 1}`];
  if (/^toe|^foot/.test(base)) return on('foot');
  const direct = {
    root: BONE.pelvis, pelvis: BONE.pelvis, spine05: BONE.pelvis, spine04: BONE.waist, spine03: BONE.waist, spine02: BONE.chest, spine01: BONE.chest,
    breast: BONE.chest, neck01: BONE.neck, neck02: BONE.neck,
    clavicle: on('shoulder'), shoulder01: on('shoulder'), upperarm01: on('upperArm'), upperarm02: on('lowerUpperArm'),
    lowerarm01: on('forearm'), lowerarm02: on('lowerForearm'), wrist: on('palm'),
    upperleg01: on('thigh'), upperleg02: on('lowerThigh'), lowerleg01: on('calf'), lowerleg02: on('calf'),
  }[base];
  if (direct !== undefined) return direct;
  return base.startsWith('metacarpal') ? on('palm') : BONE.head;
}
const weightsOf = vertices.map(() => new Map());
for (const [name, list] of Object.entries(JSON.parse(read('default_weights.mhw')).weights)) {
  const bone = boneFor(name);
  for (const [i, w] of list) weightsOf[i]?.set(bone, (weightsOf[i].get(bone) ?? 0) + w);
}

const bump = (v, middle, width) => Math.exp(-(((v - middle) / width) ** 2));
const trunk = new Set([BONE.pelvis, BONE.waist, BONE.chest]);
vertices.forEach((v, i) => {
  const share = [...weightsOf[i]].reduce((sum, [b, w]) => sum + (trunk.has(b) ? w : 0), 0);
  v[0] *= 1 - share * 0.1 * bump(v[1], 0.19, 0.11);
  v[2] = 0.01 + (v[2] - 0.01) * (1 - share * 0.07 * bump(v[1], 0.19, 0.12));
});

const quads = faces.body;
const used = [...new Set(quads.flat())];
const renumber = new Map(used.map((v, i) => [v, i]));
const mesh = used.map((v) => vertices[v]);
const skinTriangles = quads.flatMap((q) => (q.length === 4 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [q])).map((t) => t.map((v) => renumber.get(v)));
const four = (map) => {
  const top = [...map].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = top.reduce((s, [, w]) => s + w, 0) || 1;
  while (top.length < 4) top.push([0, 0]);
  return top.map(([b, w]) => [b, w / total]);
};
const skin = used.map((v) => four(weightsOf[v]));

// MediaPipe's average face, mirrored like the figure and laid over the mesh's own face.
const canonical = read('canonical_face_model.obj').split('\n').filter((l) => l.startsWith('v ')).map((l) => {
  const [x, y, z] = l.split(/\s+/).slice(1).map(Number);
  return [-x, y, z];
});
const mean = (ids, k) => ids.reduce((s, i) => s + canonical[i][k], 0) / ids.length;
const eye = ends['eye.L'].head;
const faceVertices = mesh.filter((v) => Math.abs(v[0]) < 0.012 && v[1] > eye[1] - 0.13 && v[2] > 0.05);
const nose = faceVertices.filter((v) => v[1] < eye[1] - 0.015 && v[1] > eye[1] - 0.06).reduce((a, b) => (b[2] > a[2] ? b : a));
const chin = faceVertices.filter((v) => v[1] < nose[1] - 0.05 && v[2] > nose[2] - 0.045).reduce((a, b) => (b[1] < a[1] ? b : a));
const brow = mean([33, 133, 263, 362], 1);
const across = Math.abs(eye[0]) / Math.abs(mean([263, 362], 0));
const upright = (eye[1] - chin[1]) / (brow - canonical[152][1]);
const size = (across + upright) / 2;
const face = canonical.map(([x, y, z]) => [x * size, eye[1] + (y - brow) * size, nose[2] + (z - canonical[4][2]) * size]);
console.log({ eye, nose, chin, across, upright });

// A smooth head without features: the real head's outline seen from its middle, blurred where the face is.
const CORE = [0, eye[1] + 0.004, 0.045];
const ROUND = 112;
const TALL = 80;
const onHead = (v) => skin[v].reduce((sum, [b, w]) => sum + (b === BONE.head ? w : 0), 0);
const headTriangles = skinTriangles.filter((t) => t.every((v) => onHead(v) > 0.5));
function farthest(from, way, among) {
  let best = 0;
  for (const [a, b, c] of among) {
    const e1 = sub(mesh[b], mesh[a]);
    const e2 = sub(mesh[c], mesh[a]);
    const h = cross(way, e2);
    const det = dot(e1, h);
    if (Math.abs(det) < 1e-14) continue;
    const s = sub(from, mesh[a]);
    const u = dot(s, h) / det;
    const q = cross(s, e1);
    const v = dot(way, q) / det;
    if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, dot(e2, q) / det);
  }
  return best;
}
const wayOf = (row, column) => {
  const down = (Math.PI * row) / TALL;
  const turn = (2 * Math.PI * column) / ROUND;
  return [Math.sin(down) * Math.sin(turn), Math.cos(down), Math.sin(down) * Math.cos(turn)];
};
const SIDE = 0.0735;
const jaw = (z) => chin[1] + 0.004 + Math.max(0, chin[2] - 0.03 - z) * 0.42;
const spots = [];
for (let row = 0; row <= TALL; row++) for (let column = 0; column < ROUND; column++) {
  const way = wayOf(row, column);
  let r = farthest(CORE, way, headTriangles) || 0.12;
  r = Math.min(r, SIDE / Math.max(1e-6, Math.abs(way[0])));
  for (let i = 0; i < 12 && CORE[1] + way[1] * r < jaw(CORE[2] + way[2] * r); i++) r *= 0.965;
  spots.push({ way, r });
}
const blurred = spots.map(({ way }) => {
  const front = smooth(0.35, 0.8, way[2]) * smooth(0.75, 0.2, way[1]);
  const width = 0.085 + 0.14 * front;
  let total = 0;
  let sum = 0;
  for (const other of spots) {
    const near = dot(way, other.way);
    if (near < Math.cos(width * 2.6)) continue;
    const w = Math.exp(-(1 - near) / (width * width)) * Math.sqrt(Math.max(1e-4, 1 - other.way[1] ** 2));
    total += w;
    sum += w * other.r;
  }
  return sum / total;
});
const baseVertices = mesh.length;
blurred.forEach((r, i) => {
  mesh.push(CORE.map((c, k) => c + spots[i].way[k] * r));
  skin.push([[BONE.head, 1], [0, 0], [0, 0], [0, 0]]);
});
const shell = [];
for (let row = 0; row < TALL; row++) for (let column = 0; column < ROUND; column++) {
  const at = (r, c) => baseVertices + r * ROUND + (c % ROUND);
  const [a, b, c, d] = [at(row, column), at(row + 1, column), at(row + 1, column + 1), at(row, column + 1)];
  if (row > 0) shell.push([a, b, d]);
  if (row < TALL - 1) shell.push([b, c, d]);
}
const inShell = (p) => {
  const off = sub(p, CORE);
  const way = unit(off);
  const row = Math.round((Math.acos(way[1]) / Math.PI) * TALL);
  const column = Math.round(((Math.atan2(way[0], way[2]) / (2 * Math.PI)) * ROUND + ROUND)) % ROUND;
  return Math.hypot(...off) < blurred[row * ROUND + column] - 0.004;
};
const keep = skinTriangles.filter((t) => {
  const middle = [0, 1, 2].map((k) => t.reduce((sum, v) => sum + mesh[v][k] / 3, 0));
  return !inShell(middle) && !(t.some((v) => onHead(v) > 0.45) && middle[1] > jaw(middle[2]) + 0.012);
});
// Loop subdivision: the skin gets four times the triangles and loses its corners up close.
function refine(list) {
  const edges = new Map();
  const ring = new Map();
  const edgeKey = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
  for (const t of list) t.forEach((a, i) => {
    const [b, c] = [t[(i + 1) % 3], t[(i + 2) % 3]];
    const k = edgeKey(a, b);
    if (!edges.has(k)) edges.set(k, { ends: [a, b], far: [] });
    edges.get(k).far.push(c);
    if (!ring.has(a)) ring.set(a, { all: new Set(), rim: new Set() });
    ring.get(a).all.add(b).add(c);
  });
  for (const { ends: [a, b], far } of edges.values()) if (far.length !== 2) { ring.get(a).rim.add(b); ring.get(b).rim.add(a); }
  const sum = (ids) => ids.reduce((s, i) => s.map((c, k) => c + mesh[i][k]), [0, 0, 0]);
  const moved = [...ring].map(([v, { all, rim }]) => {
    if (rim.size) return [v, rim.size === 2 ? sum([...rim]).map((c, k) => c / 8 + mesh[v][k] * 0.75) : mesh[v]];
    const n = all.size;
    const pull = (0.625 - (0.375 + 0.25 * Math.cos((2 * Math.PI) / n)) ** 2) / n;
    return [v, sum([...all]).map((c, k) => c * pull + mesh[v][k] * (1 - n * pull))];
  });
  for (const edge of edges.values()) {
    const { ends: [a, b], far } = edge;
    edge.spot = mesh.length;
    mesh.push(far.length === 2 ? sum([a, b]).map((c, k) => c * 0.375 + (mesh[far[0]][k] + mesh[far[1]][k]) / 8) : sum([a, b]).map((c) => c / 2));
    const shared = new Map();
    for (const [bone, w] of [...skin[a], ...skin[b]]) if (w) shared.set(bone, (shared.get(bone) ?? 0) + w / 2);
    skin.push(four(shared));
  }
  for (const [v, p] of moved) mesh[v] = p;
  const half = (a, b) => edges.get(edgeKey(a, b)).spot;
  return list.flatMap(([a, b, c]) => {
    const [x, y, z] = [half(a, b), half(b, c), half(c, a)];
    return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]];
  });
}
const fineSkin = refine(keep);

// Skin near a joint shares its neighbours' bones, so it folds over a wide band instead of creasing.
const finger = (v) => skin[v].reduce((sum, [b, w]) => sum + (b >= BONE.palm0 && b <= BONE.palm1 || b >= BONE.finger000 && b < BONE.bud0 ? w : 0), 0);
const linked = new Map();
for (const t of fineSkin) t.forEach((v, i) => { if (!linked.has(v)) linked.set(v, new Set()); linked.get(v).add(t[(i + 1) % 3]).add(t[(i + 2) % 3]); });
for (let pass = 0; pass < 6; pass++) {
  const next = new Map();
  for (const [v, others] of linked) {
    if (finger(v) > 0.4) continue;
    const shared = new Map();
    for (const n of [v, ...others]) for (const [b, w] of skin[n]) if (w) shared.set(b, (shared.get(b) ?? 0) + w);
    next.set(v, four(shared));
  }
  for (const [v, weights] of next) skin[v] = weights;
}

// The neck as a tube around its axis, carried on up inside the head, so the two can be melted into one surface.
const axisFrom = ends.neck01.head;
const axisWay = unit(sub(ends.head.head, axisFrom));
const axisSide = unit(cross([0, 0, 1], axisWay));
const axisFront = cross(axisWay, axisSide);
const SLICES = 40;
const SPOKES = 48;
const NECK_TOP = 0.1;
const sliceAt = (i) => -0.05 + (0.25 * i) / (SLICES - 1);
const neckSkin = keep.filter((t) => t.every((v) => Math.abs(mesh[v][0]) < 0.14 && mesh[v][1] > axisFrom[1] - 0.12));
const tube = Array.from({ length: SLICES }, (_, i) => Array.from({ length: SPOKES }, (_, j) => {
  const turn = (2 * Math.PI * j) / SPOKES;
  const way = axisSide.map((c, k) => c * Math.sin(turn) + axisFront[k] * Math.cos(turn));
  return farthest(axisFrom.map((c, k) => c + axisWay[k] * sliceAt(i)), way, neckSkin);
}));
const jawLine = tube.findLastIndex((_, i) => sliceAt(i) < 0.034);
for (let i = jawLine - 1; i >= 0; i--) tube[i] = tube[i].map((r, j) => r || tube[i + 1][j]);
for (let i = jawLine + 1; i < SLICES; i++) tube[i] = tube[jawLine];
for (let pass = 0; pass < 5; pass++) {
  const before = tube.map((ring) => [...ring]);
  tube.forEach((ring, i) => { tube[i] = ring.map((_, j) => (before[Math.max(0, i - 1)][j] + before[Math.min(SLICES - 1, i + 1)][j] + before[i][(j + 1) % SPOKES] + before[i][(j + SPOKES - 1) % SPOKES] + 2 * before[i][j]) / 6); });
}
const grid2 = (table, row, column) => {
  const r = Math.min(table.length - 1.001, Math.max(0, row));
  const [i, u] = [Math.floor(r), r - Math.floor(r)];
  const n = table[0].length;
  const c = ((column % n) + n) % n;
  const [j, v] = [Math.floor(c) % n, c - Math.floor(c)];
  const line = (k) => table[k][j] * (1 - v) + table[k][(j + 1) % n] * v;
  return line(i) * (1 - u) + line(i + 1) * u;
};
const outOfNeck = (p) => {
  const off = sub(p, axisFrom);
  const height = dot(off, axisWay);
  const [x, z] = [dot(off, axisSide), dot(off, axisFront)];
  return Math.max(height - NECK_TOP, Math.hypot(x, z) - (1 - 0.85 * smooth(0.03, 0.085, height)) * grid2(tube, ((height + 0.05) / 0.25) * (SLICES - 1), (Math.atan2(x, z) / (2 * Math.PI)) * SPOKES));
};
const rounds = Array.from({ length: TALL + 1 }, (_, r) => blurred.slice(r * ROUND, (r + 1) * ROUND));
const outOfHead = (p) => {
  const off = sub(p, CORE);
  const far = Math.hypot(...off);
  return far - grid2(rounds, (Math.acos(off[1] / Math.max(1e-6, far)) / Math.PI) * TALL, (Math.atan2(off[0], off[2]) / (2 * Math.PI)) * ROUND);
};
const MELT = 0.04;
const meld = (p) => { const [a, b] = [outOfHead(p), outOfNeck(p)]; return Math.max(0, MELT - Math.abs(a - b)) / MELT; };
const melted = (p) => Math.min(outOfHead(p), outOfNeck(p)) - (meld(p) ** 2 * MELT) / 4;
const outward = (p) => unit([0, 1, 2].map((k) => {
  const [a, b] = [[...p], [...p]];
  a[k] += 0.002;
  b[k] -= 0.002;
  return melted(a) - melted(b);
}));

const shellSpots = new Set(shell.flat());
const buried = new Set([...shellSpots].filter((v) => outOfNeck(mesh[v]) < -0.014));
const skinNearby = [...linked.keys()].filter((v) => Math.abs(mesh[v][0]) < 0.14 && mesh[v][1] > axisFrom[1] - 0.05);
const sunk = new Set(skinNearby.filter((v) => outOfHead(mesh[v]) < -0.014));
const blendAmount = new Map();
const headShare = new Map();
for (const v of [...shellSpots, ...skinNearby]) {
  const near = meld(mesh[v]);
  if (!near) continue;
  let p = mesh[v];
  for (let step = 0; step < 12; step++) { const n = outward(p); const d = melted(p); p = p.map((c, k) => c - n[k] * d * 0.8); }
  mesh[v] = p;
  blendAmount.set(v, smooth(0, 0.35, meld(p)));
  headShare.set(v, smooth(-0.04, 0.04, outOfNeck(p) - outOfHead(p)));
}
const neckEnd = skinNearby.map((v) => ({ p: mesh[v], weights: skin[v].filter(([b]) => b !== BONE.head) })).filter(({ weights }) => weights.reduce((s, [, w]) => s + w, 0) > 0.3);
for (const [v, share] of headShare) {
  const close = neckEnd.reduce((best, n) => { const d = Math.hypot(...sub(n.p, mesh[v])); return d < best.d ? { d, n } : best; }, { d: Infinity }).n;
  const sum = close.weights.reduce((s, [, w]) => s + w, 0);
  const mixed = new Map([[BONE.head, share]]);
  for (const [b, w] of close.weights) mixed.set(b, (mixed.get(b) ?? 0) + ((1 - share) * w) / sum);
  skin[v] = four(mixed);
}

const onShell = new Set([...shellSpots].filter((v) => !blendAmount.has(v)));
const triangles = [...fineSkin.filter((t) => !t.every((v) => sunk.has(v))), ...shell.filter((t) => !t.every((v) => buried.has(v)))];

const mixed3 = (a, b, t) => a.map((c, k) => c + (b[k] - c) * t);
const normals = mesh.map(() => [0, 0, 0]);
for (const [a, b, c] of triangles) {
  const n = cross(sub(mesh[b], mesh[a]), sub(mesh[c], mesh[a]));
  for (const v of [a, b, c]) n.forEach((x, k) => { normals[v][k] += x; });
}
normals.forEach((n, i) => { normals[i] = unit(n); });
for (const [v, amount] of blendAmount) normals[v] = unit(mixed3(normals[v], outward(mesh[v]), amount));

// How hollow or raised the skin is at each point, which is what makes muscles read sharply.
const around = mesh.map(() => new Set());
for (const t of triangles) t.forEach((v, i) => { around[v].add(t[(i + 1) % 3]).add(t[(i + 2) % 3]); });
const blurOver = (values, passes) => {
  for (let pass = 0; pass < passes; pass++) values = values.map((v, i) => { let sum = v; for (const n of around[i]) sum += values[n]; return sum / (around[i].size + 1); });
  return values;
};
const bend = mesh.map((p, i) => {
  if (!around[i].size) return 0;
  let sum = 0;
  for (const n of around[i]) { const off = sub(mesh[n], p); sum += dot(off, normals[i]) / Math.max(1e-6, dot(off, off)); }
  return sum / around[i].size;
});
const fineBend = blurOver(bend, 8);
const broadBend = blurOver(bend, 56);
const relief = mesh.map((p, i) => {
  if (onShell.has(i)) return 0.5;
  const own = 0.5 - 0.5 * Math.tanh((fineBend[i] * 0.45 + (fineBend[i] - broadBend[i]) * 0.9) / 7);
  return own + (0.5 - own) * Math.max(blendAmount.get(i) ?? 0, 0.65 * smooth(0.3, 0.8, finger(i)));
});

const fine = (v) => skin[v].reduce((s, [b, w]) => s + w * (b >= BONE.finger000 && b < BONE.bud0 ? 4.2 : b === BONE.palm0 || b === BONE.palm1 ? 3 : b === BONE.head ? 2.2 : b === BONE.foot0 || b === BONE.foot1 ? 1.4 : 1), 0);
// Reflections show every small dent, so the skin is lit as if polished; the muscles stay in the relief.
for (let pass = 0; pass < 4; pass++) {
  const polished = normals.map((n, i) => {
    if (onShell.has(i) || blendAmount.has(i) || !around[i].size || fine(i) > 2.5) return n;
    return unit([...around[i]].reduce((sum, j) => sum.map((c, k) => c + normals[j][k]), n));
  });
  polished.forEach((n, i) => { normals[i] = n; });
}

let state = 7;
const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 2 ** 32; };
const density = mesh.map((_, v) => fine(v));
const areas = triangles.map(([a, b, c]) => (Math.hypot(...cross(sub(mesh[b], mesh[a]), sub(mesh[c], mesh[a]))) / 2) * ((density[a] + density[b] + density[c]) / 3));
const heap = [];
areas.reduce((s, a, i) => (heap[i] = s + a), 0);
const total = heap.at(-1);
const pick = () => {
  const goal = random() * total;
  let lo = 0;
  let hi = heap.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (heap[mid] < goal) lo = mid + 1; else hi = mid; }
  return lo;
};
const CELL = 0.0045;
const grid = new Map();
const key = (x, y, z) => ((x + 512) * 4096 + (y + 2048)) * 1024 + z + 512;
const chosen = [];
const tries = Math.round(total * POINTS_PER_AREA * 14);
for (let n = 0; n < tries; n++) {
  const at = pick();
  const t = triangles[at];
  const root = Math.sqrt(random());
  const v = random();
  const share = [Math.round((1 - root) * 255), Math.round(root * (1 - v) * 255)];
  const w = [share[0] / 255, share[1] / 255, 1 - (share[0] + share[1]) / 255];
  if (w[2] < 0) continue;
  const blend = (list) => [0, 1, 2].map((k) => list[t[0]][k] * w[0] + list[t[1]][k] * w[1] + list[t[2]][k] * w[2]);
  const p = blend(mesh);
  const spacing = 0.86 / Math.sqrt(POINTS_PER_AREA * (density[t[0]] * w[0] + density[t[1]] * w[1] + density[t[2]] * w[2]));
  const cell = p.map((c) => Math.floor(c / CELL));
  let free = true;
  for (let x = -1; x <= 1 && free; x++) for (let y = -1; y <= 1 && free; y++) for (let z = -1; z <= 1 && free; z++) {
    for (const q of grid.get(key(cell[0] + x, cell[1] + y, cell[2] + z)) ?? []) if (Math.hypot(...sub(p, q)) < spacing) { free = false; break; }
  }
  if (!free) continue;
  const k = key(...cell);
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(p);
  chosen.push([at, ...share]);
}
for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }

const side = (name) => [ends[`${name}.R`], ends[`${name}.L`]];
const rest = {
  shoulder: side('upperarm01').map((b) => b.head), collar: side('clavicle').map((b) => b.head), elbow: side('lowerarm01').map((b) => b.head),
  wrist: side('wrist').map((b) => b.head), hip: side('upperleg01').map((b) => b.head), knee: side('lowerleg01').map((b) => b.head),
  ankle: side('foot').map((b) => b.head), toe: side('foot').map((b) => b.tail),
  fingers: ['R', 'L'].map((s) => [1, 2, 3, 4, 5].map((f) => [ends[`finger${f}-1.${s}`].head, ends[`finger${f}-1.${s}`].tail, ends[`finger${f}-2.${s}`].tail, ends[`finger${f}-3.${s}`].tail])),
  neck: ends.neck01.head, skull: ends.head.head, eye: [ends['eye.R'].head, ends['eye.L'].head],
  sole: Math.min(...mesh.map((v) => v[1])), top: Math.max(...mesh.map((v) => v[1])),
};
// Thin lines of light that run over the suit, laid on the skin by shooting outward from the bones.
const between = (a, b, t) => a.map((c, k) => c + (b[k] - c) * t);
const nearBone = (names) => { const ids = new Set(names.map((n) => BONE[n])); return triangles.filter((t) => t.every((v) => skin[v].some(([b, w]) => ids.has(b) && w > 0.15))); };
const trace = (joints, out, steps, among) => joints.slice(1).flatMap((to, j) => Array.from({ length: steps }, (_, i) => {
  const from = between(joints[j], to, (i + 0.5) / steps);
  const along = unit(sub(to, joints[j]));
  const lean = typeof out === 'function' ? out(from) : out;
  const way = unit(lean.map((c, k) => c - along[k] * dot(lean, along)));
  const far = farthest(from, way, among);
  return far ? from.map((c, k) => c + way[k] * far) : null;
})).filter(Boolean);
const ahead = (p, among) => { const far = farthest([p[0], p[1], 0], [0, 0, 1], among); return [p[0], p[1], far]; };
const eased = (spots) => {
  for (let pass = 0; pass < 10; pass++) spots = spots.map((p, i) => (i && i < spots.length - 1 ? p.map((c, k) => c * 0.5 + (spots[i - 1][k] + spots[i + 1][k]) * 0.25) : p));
  return spots;
};
const pressed = (spots, among) => eased(spots).map((p) => {
  let best = p;
  let gap = Infinity;
  for (const t of among) for (const v of t) { const d = Math.hypot(...sub(mesh[v], p)); if (d < gap) { gap = d; best = v; } }
  const n = normals[best];
  const from = p.map((c, k) => c - n[k] * 0.03);
  const far = farthest(from, n, among);
  return far && far < 0.06 ? from.map((c, k) => c + n[k] * far) : p;
});
const trunkTriangles = nearBone(['pelvis', 'waist', 'chest', 'neck', 'shoulder0', 'shoulder1']);
const heart = ahead([0, 0.415], trunkTriangles);
const lines = [0, 1].flatMap((s) => {
  const x = s ? 1 : -1;
  const arm = nearBone([`shoulder${s}`, `upperArm${s}`, `lowerUpperArm${s}`, `forearm${s}`, `lowerForearm${s}`, `palm${s}`, 'chest']);
  const leg = nearBone([`thigh${s}`, `lowerThigh${s}`, `calf${s}`, 'pelvis']);
  const knuckle = rest.fingers[s][2][0];
  const front = (spots) => spots.map(([u, y]) => ahead([x * u, y], trunkTriangles));
  return [
    { kind: s, points: pressed([...front([[0.022, 0.43], [0.044, 0.462], [0.068, 0.49], [0.096, 0.512], [0.124, 0.526]]), ...trace([rest.shoulder[s], rest.elbow[s], rest.wrist[s], knuckle], [x * 0.75, 0.55, 0.12], 8, arm)], [...arm, ...trunkTriangles]) },
    { kind: 2, points: pressed([...front([[0.018, 0.397], [0.032, 0.36], [0.05, 0.31], [0.066, 0.25], [0.076, 0.19], [0.088, 0.13], [0.104, 0.085]]), ...trace([rest.hip[s], rest.knee[s], rest.ankle[s]], [x, 0, 0.55], 8, leg)], [...leg, ...trunkTriangles]) },
  ];
});

const round = (v) => (Array.isArray(v) ? v.map(round) : Math.round(v * 1e5) / 1e5);
mkdirSync(target, { recursive: true });
const layout = { vertices: mesh.length, triangles: triangles.length, points: chosen.length };
writeFileSync(join(target, 'body.json'), JSON.stringify({ layout, rest: Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, round(v)])), face: round(face), heart: round(heart), lines: lines.map(({ kind, points }) => ({ kind, points: round(points) })) }));

const bytes = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength);
const byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
writeFileSync(join(target, 'body.bin'), Buffer.concat([
  bytes(new Float32Array(mesh.flat())),
  bytes(new Float32Array(normals.flat())),
  bytes(new Uint8Array(skin.flatMap((s) => s.map(([b]) => b)))),
  bytes(new Uint8Array(skin.flatMap((s) => s.map(([, w]) => byte(w))))),
  bytes(new Uint8Array(relief.map(byte))),
  Buffer.alloc((4 - (mesh.length % 4)) % 4),
  bytes(new Uint32Array(chosen.map(([t]) => t))),
  bytes(new Uint16Array(triangles.flat())),
  bytes(new Uint8Array(chosen.flatMap(([, a, b]) => [a, b]))),
]));
console.log(layout, rest.shoulder, rest.hip);
