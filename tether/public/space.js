const RAD = Math.PI / 180;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const mul = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
const about = (axis, angle) => {
  const q = [0, 0, 0, Math.cos(angle / 2)];
  q[axis] = Math.sin(angle / 2);
  return q;
};
const inverse = ([x, y, z, w]) => [-x, -y, -z, w];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((c) => c / n);
};

export function rotate(q, v) {
  const u = [q[0], q[1], q[2]];
  const inner = cross(u, v).map((c, i) => c + q[3] * v[i]);
  return cross(u, inner).map((c, i) => v[i] + 2 * c);
}

// W3C deviceorientation: intrinsic Z-X'-Y'', world Z is up.
export function screenPose(alpha, beta, gamma, screenAngle = 0) {
  const device = mul(mul(about(2, alpha * RAD), about(0, beta * RAD)), about(1, gamma * RAD));
  return mul(device, about(2, -screenAngle * RAD));
}

// The top edge is "forward" when the phone lies flat and the back is "forward" when it is upright; their sum covers every angle between.
const forward = (pose) => unit(rotate(pose, [0, 1, -1]));

export function calibrate(pose) {
  const f = forward(pose);
  const heading = unit([f[0], f[1], 0]);
  return { heading, pitch: Math.asin(clamp(f[2], -1, 1)) };
}

export function aim(pose, reference) {
  const f = forward(pose);
  const h = reference.heading;
  const left = Math.atan2(h[0] * f[1] - h[1] * f[0], h[0] * f[0] + h[1] * f[1]);
  return { yaw: -left, pitch: Math.asin(clamp(f[2], -1, 1)) - reference.pitch };
}

function laptopAxes({ heading }) {
  const z = heading.map((c) => -c);
  const y = [0, 0, 1];
  return [cross(y, z), y, z];
}

export function laptopDirection(pose, reference, position) {
  const [x, y, z] = laptopAxes(reference);
  const toward = unit(position.map((c) => -c));
  const world = [0, 1, 2].map((i) => toward[0] * x[i] + toward[1] * y[i] + toward[2] * z[i]);
  return rotate(inverse(pose), world);
}

export function poseInLaptopFrame(pose, reference) {
  const axes = laptopAxes(reference);
  const columns = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => {
    const world = rotate(pose, v);
    return axes.map((axis) => dot(axis, world));
  });
  return quaternionFromColumns(columns);
}

function quaternionFromColumns([a, b, c]) {
  const trace = a[0] + b[1] + c[2];
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(b[2] - c[1]) * s, (c[0] - a[2]) * s, (a[1] - b[0]) * s, 0.25 / s];
  }
  if (a[0] > b[1] && a[0] > c[2]) {
    const s = 2 * Math.sqrt(1 + a[0] - b[1] - c[2]);
    return [0.25 * s, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s];
  }
  if (b[1] > c[2]) {
    const s = 2 * Math.sqrt(1 + b[1] - a[0] - c[2]);
    return [(b[0] + a[1]) / s, 0.25 * s, (c[1] + b[2]) / s, (c[0] - a[2]) / s];
  }
  const s = 2 * Math.sqrt(1 + c[2] - a[0] - b[1]);
  return [(c[0] + a[2]) / s, (c[1] + b[2]) / s, 0.25 * s, (a[1] - b[0]) / s];
}

const HALF_FOV = 34 * RAD;
export const TAN_HALF_FOV = Math.tan(HALF_FOV);
export const PHONE_LENGTH = 0.15;

// x and y are screen fractions in -1..1; |x| above 1 means beside the laptop, outside the webcam's view.
export function frameToMetres(x, y, distance, aspect = 16 / 9) {
  const beyond = Math.max(0, Math.abs(x) - 1);
  const angle = beyond
    ? Math.sign(x) * Math.min(88 * RAD, HALF_FOV + (beyond / 0.35) * (88 * RAD - HALF_FOV))
    : Math.atan(x * TAN_HALF_FOV);
  return [distance * Math.sin(angle), (distance * y * TAN_HALF_FOV) / aspect, distance * Math.cos(angle)];
}

export const closenessFor = (distance) => clamp(1 - (distance - 0.28) / 1.0, 0, 1);

export function addPhoneSighting(sightings, phone) {
  const gap = (hand) => Math.hypot(hand.x - phone.x, (hand.y - phone.y) / phone.aspect);
  const [hand] = sightings.filter((s) => gap(s) < 0.3).sort((a, b) => gap(a) - gap(b));
  if (hand) hand.phoneLike = 1;
  else sightings.push({ ...phone, phoneLike: 1 });
}
