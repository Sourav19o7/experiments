import { clamp } from './space.js';

export { clamp };

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a, otherwise = [0, 1, 0]) => {
  const n = size(a);
  return n > 1e-5 ? times(a, 1 / n) : otherwise;
};
export const square = (hint, along) => {
  const flat = add(hint, along, -dot(hint, along));
  return size(flat) > 0.05 ? unit(flat) : unit(cross(along, Math.abs(along[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]));
};
export const smooth = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
export const at = (array, i, stride = 3) => [array[i * stride], array[i * stride + 1], array[i * stride + 2]];
export const middle = (points) => points.reduce((sum, p) => add(sum, p, 1 / points.length), [0, 0, 0]);

// A rotation is the three directions that the resting x, y and z axes point to.
export const turned = (r, v) => [0, 1, 2].map((k) => r[0][k] * v[0] + r[1][k] * v[1] + r[2][k] * v[2]);
export const tidy = ([x, , z]) => {
  const front = unit(z, [0, 0, 1]);
  const side = square(x, front);
  return [side, cross(front, side), front];
};
export const blend = (a, b, t) => tidy(a.map((axis, i) => mix(axis, b[i], t)));
export const relative = (posed, rest) => [0, 1, 2].map((k) => add(add(times(posed[0], rest[0][k]), posed[1], rest[1][k]), posed[2], rest[2][k]));

export const about = (r, axis, angle) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return r.map((v) => add(add(times(v, c), cross(axis, v), s), axis, dot(axis, v) * (1 - c)));
};
export const swing = (r, from, to) => {
  const axis = cross(from, to);
  const turn = Math.max(0.02, 1 + dot(from, to));
  return tidy(r.map((v) => {
    const once = cross(axis, v);
    return add(add(v, once), cross(axis, once), 1 / turn);
  }));
};
export const twistBetween = (from, to, axis) => {
  const a = square(from, axis);
  const b = square(to, axis);
  return Math.atan2(dot(cross(a, b), axis), dot(a, b));
};

// Best rotation, size and position that lay the resting points over the seen ones.
export function layOver(rest, seen) {
  const restMiddle = middle(rest);
  const seenMiddle = middle(seen);
  let m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let spread = 0;
  rest.forEach((p, i) => {
    const a = sub(p, restMiddle);
    const b = sub(seen[i], seenMiddle);
    spread += dot(a, a);
    m = m.map((column, k) => add(column, b, a[k]));
  });
  const loose = m;
  for (let i = 0; i < 12; i++) {
    const [a, b, c] = m;
    const volume = dot(a, cross(b, c));
    if (Math.abs(volume) < 1e-18) return null;
    const inverse = [cross(b, c), cross(c, a), cross(a, b)].map((v) => times(v, 1 / volume));
    const balance = Math.sqrt(Math.hypot(...inverse.flat()) / Math.hypot(...m.flat()));
    m = m.map((column, k) => add(times(column, balance / 2), inverse[k], 1 / (2 * balance)));
  }
  const scale = m.reduce((s, axis, k) => s + dot(axis, loose[k]), 0) / spread;
  return { turn: tidy(m), scale, rest: restMiddle, at: seenMiddle };
}
