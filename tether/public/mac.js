import * as THREE from 'three';
import { AIRPODS_COLOR, DEVICE_COLORS, ORB_RADIUS, createOrb } from './orb.js';
import { createCosmos } from './cosmos.js';
import { createPowersView } from './powers-view.js';
import { POWERS, Powers } from './powers.js';
import { Moons } from './moons.js';
import { Matcher, Tracks } from './fusion.js';
import { CAMERA_Z } from './land.js';
import { clamp, closenessFor, frameToMetres } from './space.js';

const $ = (id) => document.getElementById(id);
const PHONES = 6;
const EARS = [6, 7];
const REST = { x: 0, y: -0.62, d: 0.65 };

const orb = createOrb({ canvas: $('stage'), tethers: 8, shell: 64000, perTether: 9000, ghostShare: 0.3, cameraZ: CAMERA_Z, bloom: 0.6, far: 160 });
const cosmos = createCosmos(orb);
const powers = new Powers();
const powersView = createPowersView(orb);
const noMoons = Object.assign(new Moons(), { list: [] });
const devices = new Map();
const tracks = new Tracks();
const matcher = new Matcher();
const BODY_HINT = 'Step back about 2.5 metres to bring your legs in too.';
const head = { live: false, yaw: 0, pitch: 0, roll: 0, base: null, seen: 0, face: null };
let tracker = null;
let mode = null;
let figure = null;
let figureView = null;
let bodySkin = null;
let lookingSince = 0;
let hintUntil = 0;
let socket = null;
let airpodsState = 'closed';
let joinOpen = true;

EARS.forEach((row) => {
  const t = orb.tethers[row];
  t.color.set(AIRPODS_COLOR);
  t.width = 0.016;
  t.weight = 0.6;
});

const number = (v, limit) => (Number.isFinite(v) ? clamp(v, -limit, limit) : 0);

function connect() {
  socket = new WebSocket(`ws://${location.host}/ws/mac`);
  socket.onmessage = (e) => receive(JSON.parse(e.data));
  socket.onopen = () => say('');
  socket.onclose = () => {
    for (const id of [...devices.keys()]) leave(id);
    say('The Tether server stopped. Start it again and this page will reconnect.');
    setTimeout(connect, 1500);
  };
}
const send = (message) => socket?.readyState === 1 && socket.send(JSON.stringify(message));

function receive(m) {
  const device = devices.get(m.id);
  if (m.t === 'config') {
    $('qr').hidden = !m.phoneUrl;
    if (m.phoneUrl) $('qr').src = `/api/qr.svg?${Date.now()}`;
    else $('joinHelp').textContent = 'This Mac is not on Wi-Fi. Connect it to the same network as your phone, then restart Tether.';
  } else if (m.t === 'join') join(m);
  else if (m.t === 'leave') leave(m.id);
  else if (m.t === 's' && device) {
    device.motion = clamp(number(m.m, 40), 0, 40);
    device.aim = { yaw: number(m.a?.[0], Math.PI), pitch: number(m.a?.[1], Math.PI) };
    if (Array.isArray(m.q) && m.q.length === 4) device.turn.set(...m.q.map((v) => number(v, 1))).normalize();
    if (Array.isArray(m.f)) device.force.set(number(m.f[0], 30), number(m.f[1], 30), number(m.f[2], 30));
  } else if (m.t === 'tap' && device) device.tether.receivePulse();
  else if (m.t === 'recenter' && device) device.spot = { ...REST };
  else if (m.t === 'head') headMoved(m);
  else if (m.t === 'airpods') setAirpods(m.state);
}

function join({ id, slot, name }) {
  if (devices.has(id) || slot >= PHONES) return;
  const tether = orb.tethers[slot];
  const tint = DEVICE_COLORS[slot];
  tether.color.set(tint);
  tether.width = 0.05;
  tether.connected = true;
  const device = {
    id, name, slot, tint, tether, motion: 0, aim: { yaw: 0, pitch: 0 }, aimAtLoss: null, mode: 'aim',
    turn: new THREE.Quaternion(), force: new THREE.Vector3(), spot: { ...REST }, row: document.createElement('li'),
  };
  device.row.style.setProperty('--tint', tint);
  device.label = document.createElement('b');
  device.label.textContent = name;
  device.detail = document.createElement('span');
  device.row.append(document.createElement('i'), device.label, device.detail);
  $('devices').append(device.row);
  devices.set(id, device);
  tether.place(sceneTarget(device.spot));
  showJoin(false);
}

function leave(id) {
  const device = devices.get(id);
  if (!device) return;
  device.tether.connected = false;
  device.row.remove();
  devices.delete(id);
  if (!devices.size && mode !== 'body') showJoin(true);
}

function showJoin(open) {
  joinOpen = open;
  $('join').hidden = !open;
  $('add').hidden = open && !devices.size;
  $('add').textContent = open ? 'Hide code' : 'Add a phone';
}

function say(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

const target = new THREE.Vector3();
function sceneTarget({ x, y, d }) {
  const far = clamp((d - 0.25) / 0.9, 0, 1);
  const z = 0.6 + 1.1 * far;
  const depth = (orb.camera.position.z - z) / orb.camera.position.z;
  target.set(x * orb.view.halfWidth * depth, y * orb.view.halfHeight * depth, z);
  if (Math.abs(x) < 1) { target.x *= 0.8 + 0.25 * far; target.y *= 0.8 + 0.25 * far; }
  const clear = ORB_RADIUS * 1.75;
  const inside = clamp(1 - Math.hypot(target.x, target.y) / clear, 0, 1);
  target.y -= inside * clear;
  target.z += inside * 0.9;
  return target;
}

function locate(device, track, dt) {
  const { spot, aim } = device;
  const follow = (x, y, d, rate) => {
    const ease = 1 - Math.exp(-dt * rate);
    spot.x += (x - spot.x) * ease;
    spot.y += (y - spot.y) * ease;
    spot.d += (d - spot.d) * ease;
  };
  if (device.dragging) {
    device.mode = 'placed';
  } else if (track) {
    device.mode = 'seen';
    device.aimAtLoss = null;
    follow(clamp(track.x * 1.08, -1.1, 1.1), clamp(track.y, -1, 1), track.d, 22);
  } else if (device.mode === 'seen' || device.mode === 'beside') {
    if (!device.aimAtLoss) device.aimAtLoss = { ...aim, side: Math.abs(spot.x) > 0.62 ? Math.sign(spot.x) * 1.35 : spot.x, y: spot.y };
    device.mode = 'beside';
    const from = device.aimAtLoss;
    follow(from.side + (aim.yaw - from.yaw) * 0.5, clamp(from.y + (aim.pitch - from.pitch) * 0.5, -1.1, 1.1), spot.d, 5);
  } else if (device.mode === 'placed') {
    if (!device.aimAtLoss) device.aimAtLoss = { ...aim, x: spot.x, y: spot.y };
    const from = device.aimAtLoss;
    follow(from.x + (aim.yaw - from.yaw) * 0.9, from.y + (aim.pitch - from.pitch) * 0.9, spot.d, 12);
  } else {
    follow(clamp(aim.yaw / 0.6, -1.35, 1.35), clamp(REST.y + aim.pitch / 0.55, -1.1, 1.1), REST.d, 12);
  }
}

const DETAIL = {
  seen: (d) => `${Math.round(d.spot.d * 100)} cm away`,
  beside: (d) => (d.spot.x < -1 ? 'off to the left' : d.spot.x > 1 ? 'off to the right' : 'out of the webcam’s view'),
  placed: () => 'placed by hand',
  aim: () => 'following its tilt',
};

function updateDevices(dt, now) {
  const reading = tracker?.read(now * 1000, mode === 'body' ? devices.size > 0 : head.live);
  if (reading) {
    tracks.update(reading.detections, now);
    head.face = reading.face;
    if (reading.body) { figure.observe(reading.body, reading.body.now / 1000); readings++; }
    else drawSees();
  }
  updateFigure(dt, now);
  const list = tracker ? tracks.list : [];
  const held = matcher.update([...devices.values()], list, dt);
  let energy = 0;
  orb.shove.set(0, 0, 0);
  for (const device of devices.values()) {
    const track = list.find((t) => t.id === held.get(device.id));
    locate(device, track, dt);
    const { tether, spot } = device;
    const inHand = device.inHand = Boolean(figure?.visible && track?.side !== undefined);
    if (inHand) {
      tether.target.fromArray(figure.palms[track.side].at);
      figure.tints[track.side] = tether.color.toArray();
    } else tether.target.copy(sceneTarget(spot));
    tether.turn.slerp(device.turn, 1 - Math.exp(-dt * 18));
    tether.closeness += (closenessFor(spot.d) - tether.closeness) * (1 - Math.exp(-dt * 8));
    tether.energy += (clamp(device.motion / 6, 0, 1) - tether.energy) * (1 - Math.exp(-dt * 7));
    const ghostSize = inHand ? 0.1 * figure.metre : 0.34 + 0.6 * tether.closeness;
    tether.ghostSize += (ghostSize - tether.ghostSize) * (1 - Math.exp(-dt * 8));
    tether.push.copy(device.force).multiplyScalar(5);
    orb.shove.addScaledVector(device.force, 0.12 * tether.closeness);
    energy = Math.max(energy, tether.energy * (0.4 + 0.6 * tether.closeness));
    const detail = DETAIL[device.mode](device);
    if (device.detail.textContent !== detail) device.detail.textContent = detail;
  }
  return energy;
}

let readings = 0;
let counted = 0;
let starved = 0;
function watchTracking(dt) {
  counted += dt;
  if (counted < 1) return;
  const rate = readings / counted;
  [readings, counted] = [0, 0];
  starved = mode === 'body' && figure?.visible && rate < 18 ? starved + 1 : 0;
  if (starved >= 2 && orb.lighten(1.25)) starved = 0;
}

const earbuds = new THREE.Color(AIRPODS_COLOR).toArray();
function updateFigure(dt, now) {
  watchTracking(dt);
  if (figure) {
    figure.buds = head.live ? earbuds : null;
    figure.advance(dt, now, { halfHeight: orb.view.halfHeight, cameraZ: orb.camera.position.z });
    figure.tints = [null, null];
    if (mode === 'body') guide(now);
  }
  figureView?.frame(dt, figure, powersView.glows);
  if (figure && mode !== 'body' && !figureView.form) figure = null;
}

function guide(now) {
  if (figure.visible) {
    if (!lookingSince) return now > hintUntil && $('notice').textContent === BODY_HINT && say('');
    lookingSince = 0;
    say(figure.legs < 0.4 ? BODY_HINT : '');
    hintUntil = now + 7;
  } else if (!lookingSince) lookingSince = now;
  else if (now - lookingSince > 2.5 && $('notice').hidden) say('The webcam can’t see you yet. Step into view, with your shoulders showing.');
}

function headMoved(m) {
  const pose = { yaw: -number(m.yaw, 7), pitch: number(m.pitch, 7), roll: number(m.roll, 7) };
  if (!head.base) head.base = { ...pose };
  head.seen = performance.now();
  if (!head.live) { head.live = true; setAirpods('live'); }
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (const k of ['yaw', 'pitch', 'roll']) {
    head[k] = wrap(pose[k] - head.base[k]);
    head.base[k] += head[k] * 0.0006;
  }
}

function updateHead() {
  if (head.live && performance.now() - head.seen > 2500) { head.live = false; setAirpods('searching'); }
  const face = head.face ?? { left: { x: -0.17, y: 0.72 }, right: { x: 0.17, y: 0.72 }, d: 0.7 };
  EARS.forEach((row, i) => {
    const t = orb.tethers[row];
    t.connected = head.live && !figure?.visible;
    if (!t.connected) return;
    const ear = i ? face.right : face.left;
    const sway = head.face ? 0 : head.yaw * 0.35;
    t.target.copy(sceneTarget({ x: (ear.x + sway) * 1.2 + (i ? 0.14 : -0.14), y: Math.max(0.95, ear.y) + (head.face ? 0 : head.pitch * 0.3), d: face.d }));
    t.closeness = closenessFor(face.d);
  });
  orb.gaze.yaw = head.live ? head.yaw * 1.1 : 0;
  orb.gaze.pitch = head.live ? -head.pitch : 0;
  orb.gaze.roll = head.live ? -head.roll : 0;
}

const AIRPODS_TEXT = {
  searching: 'Looking for AirPods. Put them in and choose them as this Mac’s sound output.',
  denied: 'macOS blocked AirPods motion. Allow Tether AirPods in System Settings, Privacy & Security, Motion & Fitness.',
  unsupported: 'This Mac can’t read headphone motion.',
};
function setAirpods(state) {
  airpodsState = state;
  if (state === 'closed') { head.live = false; head.base = null; }
  if (state === 'disconnected') airpodsState = 'searching';
  $('airpods').setAttribute('aria-pressed', String(airpodsState === 'live' || airpodsState === 'searching'));
  $('airpods').textContent = airpodsState === 'closed' ? 'Connect AirPods' : 'Disconnect AirPods';
  say(AIRPODS_TEXT[airpodsState] ?? '');
}
$('airpods').onclick = async () => {
  if (airpodsState !== 'closed') return send({ t: 'quit-airpods' });
  const res = await fetch('/api/airpods', { method: 'POST' });
  if (!res.ok) say('The AirPods helper isn’t built. Run ./setup.sh in the tether folder.');
};

const MODES = {
  phone: { button: $('camera'), idle: 'Track with webcam', busy: 'Starting webcam', active: 'Stop webcam' },
  body: { button: $('body'), idle: 'Mirror my body', busy: 'Starting body tracking', active: 'Stop mirroring' },
};

async function openTracker(wanted) {
  if (wanted === 'phone') return (await import('./tracker.js')).startTracker();
  const [{ startBodyTracker }, { Figure }, { createFigureView }, { loadBodySkin }] = await Promise.all([
    import('./body.js'), import('./figure.js'), import('./figure-view.js'), import('./body-skin.js'),
  ]);
  const [started, skin] = await Promise.all([startBodyTracker(), bodySkin ??= loadBodySkin()]);
  figureView ??= createFigureView(orb, skin);
  figure = new Figure(skin.form);
  lookingSince = performance.now() / 1000;
  return started;
}

function closeTracker() {
  tracker?.stop();
  tracker = null;
  mode = null;
  head.face = null;
  figure?.leave();
  for (const d of devices.values()) d.mode = 'aim';
}

function showModes() {
  for (const [name, { button, idle, active }] of Object.entries(MODES)) {
    button.disabled = false;
    button.textContent = mode === name ? active : idle;
    button.setAttribute('aria-pressed', String(mode === name));
  }
  $('sees').hidden = mode !== 'phone';
}

async function toggle(wanted) {
  const turningOff = mode === wanted;
  closeTracker();
  say('');
  if (!turningOff) {
    for (const { button } of Object.values(MODES)) button.disabled = true;
    MODES[wanted].button.textContent = MODES[wanted].busy;
    try {
      tracker = await openTracker(wanted);
      mode = wanted;
    } catch (error) {
      console.error(error);
      say(error.name === 'NotAllowedError'
        ? 'Webcam access is blocked. Allow it from the icon in the address bar, then try again.'
        : `The webcam couldn’t start: ${error.message}`);
    }
  }
  showJoin(mode !== 'body' && !devices.size);
  showModes();
  wake();
}
$('camera').onclick = () => toggle('phone');
$('body').onclick = () => toggle('body');

const sees = $('sees').getContext('2d');
function drawSees() {
  sees.clearRect(0, 0, 320, 180);
  const dot = (x, y, r, color) => {
    sees.fillStyle = color;
    sees.beginPath();
    sees.arc((x + 1) * 160, (1 - y) * 90, r, 0, 7);
    sees.fill();
  };
  for (const t of tracks.list) {
    const owner = [...devices.values()].find((d) => matcher.held.get(d.id) === t.id);
    dot(t.x, t.y, clamp(6 / t.d, 5, 22), owner?.tint ?? 'rgb(243 234 217 / .35)');
  }
  if (head.face) for (const ear of [head.face.left, head.face.right]) dot(ear.x, ear.y, 4, AIRPODS_COLOR);
}

const powerRows = Object.entries(POWERS).map(([id, { name, how, color }]) => {
  const row = document.createElement('li');
  row.style.setProperty('--tint', color);
  row.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('span'), { textContent: how }));
  $('powers').append(row);
  return { id, row };
});
let guideOpen = true;
let lastPower = null;
function showPowers() {
  $('powers').hidden = !guideOpen || mode !== 'body';
  $('guide').hidden = mode !== 'body';
  for (const { id, row } of powerRows) row.classList.toggle('on', powers.active.has(id));
  const [now = null] = powers.active;
  if (now === lastPower) return;
  lastPower = now;
  $('power').classList.toggle('on', Boolean(now));
  if (!now) return;
  $('power').textContent = POWERS[now].name;
  $('power').style.setProperty('--tint', POWERS[now].color);
}
$('guide').onclick = () => {
  guideOpen = !guideOpen;
  $('guide').setAttribute('aria-pressed', String(guideOpen));
};

$('space').onclick = () => {
  cosmos.shown = !cosmos.shown;
  $('space').setAttribute('aria-pressed', String(cosmos.shown));
};
$('add').onclick = () => showJoin(!joinOpen);
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());

const stage = $('stage');
const pointer = (e) => ({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 });
let grabbed = null;
let pressedAt = 0;
stage.onpointerdown = (e) => {
  pressedAt = performance.now();
  const at = pointer(e);
  const near = [...devices.values()]
    .map((d) => ({ d, gap: Math.hypot((d.spot.x - at.x) * orb.view.halfWidth, (d.spot.y - at.y) * orb.view.halfHeight) }))
    .sort((a, b) => a.gap - b.gap)[0];
  if (near?.gap < 0.8) {
    grabbed = near.d;
    grabbed.dragging = true;
  } else if (!cosmos.grab(at)) return;
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (grabbed) Object.assign(grabbed.spot, pointer(e));
  else cosmos.drag(pointer(e));
};
stage.onwheel = (e) => {
  for (const d of devices.values()) if (d.mode === 'placed') d.spot.d = clamp(d.spot.d * Math.exp(e.deltaY * 0.002), 0.2, 2);
};
stage.onpointerup = stage.onpointercancel = (e) => {
  cosmos.release();
  if (grabbed) {
    grabbed.dragging = false;
    grabbed.aimAtLoss = null;
    grabbed = null;
  } else if (performance.now() - pressedAt < 300) {
    for (const d of devices.values()) { d.tether.sendPulse(); send({ t: 'tap', id: d.id }); }
    cosmos.tap(pointer(e));
  }
};

let quietTimer;
function wake() {
  document.body.classList.remove('quiet');
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => {
    if ((devices.size || mode === 'body') && !joinOpen && $('notice').hidden) document.body.classList.add('quiet');
  }, 6000);
}
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, wake);

setInterval(() => {
  for (const d of devices.values()) {
    const p = frameToMetres(d.spot.x, d.spot.y, d.spot.d).map((v) => Number(v.toFixed(3)));
    send({ t: 'place', id: d.id, p, c: Number(d.tether.closeness.toFixed(3)), mode: d.mode });
  }
}, 33);

let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.1);
  last = now;
  updateHead();
  const energy = updateDevices(dt, now / 1000);
  const body = figure?.visible && mode === 'body' ? figure : null;
  const events = powers.step(dt, body, cosmos.shown ? cosmos.moons : noMoons, cosmos.footing.level);
  for (const e of events) if (e.kind !== 'cast' && e.kind !== 'launch') cosmos.wave(e.at, Math.min(1, e.strength), e.color);
  orb.core.pace = 1 - 0.9 * powers.slow;
  cosmos.frame(dt, figure, [...devices.values()].filter((d) => !d.inHand).map((d) => ({ id: d.id, at: d.tether.end.toArray() })), powers);
  powersView.frame(dt, powers, events, body);
  showPowers();
  orb.frame(dt, energy);
  requestAnimationFrame(loop);
}
connect();
wake();
requestAnimationFrame(loop);
window.tether = { cosmos, powers, devices, tracks, matcher, orb, head, get figure() { return figure; }, get form() { return figureView?.form; } };
