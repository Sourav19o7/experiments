import * as THREE from 'three';
import { DEVICE_COLORS, IVORY, createOrb } from './orb.js';
import { openLink } from './link.js';
import { aim, calibrate, clamp, laptopDirection, poseInLaptopFrame, rotate, screenPose } from './space.js';

const $ = (id) => document.getElementById(id);
const orb = createOrb({
  canvas: $('stage'), tethers: 1, shell: 26000, perTether: 9000, base: DEVICE_COLORS[0], cameraZ: 6.4, maxRatio: 2.2, bloom: 0.4,
});
const [tether] = orb.tethers;
tether.color.set(IVORY);
tether.width = 0.07;

let pose = null;
let reference = null;
let link = null;
let sensors = false;
let place = [0, 0, 0.65];
let closeness = 0.5;
let motion = 0;
const force = new THREE.Vector3();
const toward = new THREE.Vector3(0, 1, 0);
const swipe = { yaw: 0, pitch: 0 };

let hintTimer;
function hint(text, stay = false) {
  clearTimeout(hintTimer);
  $('hint').textContent = text;
  $('hint').classList.remove('gone');
  if (!stay) hintTimer = setTimeout(() => $('hint').classList.add('gone'), 5000);
}

const screenAngle = () => screen.orientation?.angle ?? window.orientation ?? 0;

function onOrientation(e) {
  if (e.alpha === null && e.beta === null) return;
  sensors = true;
  pose = screenPose(e.alpha ?? 0, e.beta ?? 0, e.gamma ?? 0, screenAngle());
  reference ??= calibrate(pose);
}

function onMotion(e) {
  const a = e.acceleration;
  if (!a || a.x === null) return;
  const r = e.rotationRate;
  const turning = r ? Math.hypot(r.alpha ?? 0, r.beta ?? 0, r.gamma ?? 0) / 120 : 0;
  motion += (Math.hypot(a.x, a.y, a.z) + turning - motion) * 0.15;
  force.lerp(scratch.set(a.x, a.y, a.z), 0.35);
}
const scratch = new THREE.Vector3();

async function askForSensors() {
  // iOS only shows the prompt when both requests are made synchronously inside the tap.
  const asks = [window.DeviceOrientationEvent, window.DeviceMotionEvent]
    .filter((E) => typeof E?.requestPermission === 'function')
    .map((E) => E.requestPermission());
  const answers = await Promise.all(asks).catch(() => ['denied']);
  addEventListener('deviceorientation', onOrientation);
  addEventListener('devicemotion', onMotion);
  return answers.every((a) => a === 'granted');
}

async function keepAwake() {
  try { await navigator.wakeLock?.request('screen'); } catch { /* low power mode refuses it */ }
}

$('start').onclick = async () => {
  const allowed = await askForSensors();
  $('welcome').hidden = true;
  keepAwake();
  link = openLink({ onMessage: receive, onState });
  setTimeout(() => {
    if (!allowed) hint('Motion is blocked, so drag to steer. To allow it, close this tab in Safari and scan again.', true);
    else if (!sensors) hint('No motion sensor found. Drag to steer instead.');
  }, 1800);
};

function onState(state) {
  tether.connected = state === 'connected';
  if (state === 'connected') hint('Move me around. Tap to send a pulse, double-tap to re-centre.');
  if (state === 'waiting') hint('Looking for the Mac. Check that Tether is still running on it.', true);
  if (state === 'full') hint('Six phones are already connected.', true);
}

function receive(m) {
  if (m.t === 'welcome') orb.setBase(DEVICE_COLORS[m.slot]);
  else if (m.t === 'place' && Array.isArray(m.p)) { place = m.p; closeness = m.c; }
  else if (m.t === 'tap') tether.receivePulse();
}

function currentPose() {
  if (sensors) return { pose, reference };
  const upright = screenPose(0, 60, 0);
  return { pose: screenPose(-swipe.yaw * 57.3, 60 + swipe.pitch * 57.3, 0), reference: calibrate(upright) };
}

setInterval(() => {
  if (!link || (sensors && !reference)) return;
  const now = currentPose();
  const { yaw, pitch } = aim(now.pose, now.reference);
  const turn = poseInLaptopFrame(now.pose, now.reference);
  const pushed = rotate(turn, force.toArray());
  const round = (v) => Number(v.toFixed(4));
  link.send({ t: 's', q: turn.map(round), a: [round(yaw), round(pitch)], m: round(motion), f: pushed.map(round) });
}, 25);

let lastTap = 0;
let press = null;
const stage = $('stage');
stage.onpointerdown = (e) => {
  press = { x: e.clientX, y: e.clientY, moved: 0 };
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (!press) return;
  const dx = e.clientX - press.x;
  const dy = e.clientY - press.y;
  press.moved += Math.hypot(dx, dy);
  Object.assign(press, { x: e.clientX, y: e.clientY });
  if (sensors) return;
  swipe.yaw = clamp(swipe.yaw + dx * 0.005, -1.2, 1.2);
  swipe.pitch = clamp(swipe.pitch - dy * 0.004, -0.9, 0.5);
};
stage.onpointerup = () => {
  const tapped = press && press.moved < 12;
  press = null;
  if (!tapped || !link) return;
  const now = performance.now();
  if (now - lastTap < 320) {
    if (pose) reference = calibrate(pose);
    Object.assign(swipe, { yaw: 0, pitch: 0 });
    link.send({ t: 'recenter' });
    hint('Re-centred on the Mac.');
  } else {
    tether.sendPulse();
    link.send({ t: 'tap' });
  }
  lastTap = now;
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && link) keepAwake(); });

function pointTether(dt) {
  if (sensors && !reference) return;
  const now = currentPose();
  const [x, y, z] = laptopDirection(now.pose, now.reference, place);
  scratch.set(x, y, z);
  // A laptop straight behind the glass would hide its own tether behind the orb, so the line leans toward the top edge.
  const flat = Math.hypot(x, y);
  if (flat < 0.75) scratch.y += (0.75 - flat) * (y < -0.3 ? -1 : 1);
  scratch.z = clamp(scratch.z, -0.3, 0.3);
  toward.lerp(scratch.normalize(), 1 - Math.exp(-dt * 14)).normalize();
  tether.target.copy(toward).multiplyScalar(8);
}

let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.1);
  last = now;
  pointTether(dt);
  const ease = 1 - Math.exp(-dt * 8);
  tether.closeness += (closeness - tether.closeness) * ease;
  tether.energy += (clamp(motion / 6, 0, 1) - tether.energy) * ease;
  tether.push.copy(force).multiplyScalar(-14);
  orb.shove.copy(force).multiplyScalar(-1.6);
  if (!sensors) motion *= 0.95;
  orb.frame(dt, tether.energy);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.tether = { orb, tether, get link() { return link; }, get sensors() { return sensors; }, toward };
