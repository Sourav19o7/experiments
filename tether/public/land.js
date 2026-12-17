import { clamp } from './space.js';
import { smooth } from './body-math.js';

export const GROUND = -2.75;
export const CAMERA_Z = 8.2;
export const NEAREST = 2.6;
export const FARTHEST = 84;

const hash = (x, y) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export function noise(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * t * (t * (t * 6 - 15) + 10));
  const near = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const far = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return (near + (far - near) * v) * 2 - 1;
}

function ridges(x, y) {
  let sum = 0;
  let size = 0.5;
  let carry = 1;
  for (let octave = 0; octave < 5; octave++) {
    const ridge = (1 - Math.abs(noise(x, y))) ** 2;
    sum += ridge * size * carry;
    carry = clamp(ridge * 1.6, 0, 1);
    [x, y] = [x * 1.62 + y * 1.18 + 7.3, y * 1.62 - x * 1.18 + 3.1];
    size *= 0.48;
  }
  return sum;
}

const CRATERS = [[-6.5, -7, 2.3], [7.5, -10, 3.1], [3.4, -17, 2.2], [-13, -16, 3.6], [5.2, -3.4, 1.15], [-3.6, -11.5, 1.2], [15, -22, 4.2], [-4.6, -2.2, 0.75]];
const crater = (x, z, [cx, cz, r]) => {
  const d = Math.hypot(x - cx, z - cz) / r;
  if (d > 1.9) return 0;
  const bowl = d < 1 ? (d * d - 1) * 0.3 : 0;
  return r * (bowl + 0.16 * Math.exp(-(((d - 1) / 0.22) ** 2)));
};

// Height above the plain: flat where the figure stands, hills beyond, with a gap toward the planet.
export function hills(x, z) {
  const away = Math.hypot(x * 0.9, z + 0.5);
  const ahead = Math.max(1, CAMERA_Z - z);
  const aside = Math.abs(x + 1.5) / ahead;
  const rise = smooth(6, 26, away) * (0.16 + 0.84 * smooth(0.06, 0.52, aside));
  const peaks = rise * (ridges(x * 0.075 + 4.2, z * 0.075 + 1.7) ** 1.35) * 11.5;
  const dunes = smooth(2.2, 9, away) * (noise(x * 0.23 + 9, z * 0.34) * 0.42 + noise(x * 0.7, z * 0.9 + 5) * 0.11);
  return peaks + dunes + noise(x * 1.1 + 2, z * 1.3) * 0.035 + CRATERS.reduce((sum, c) => sum + crater(x, z, c), 0);
}

// The ground curves away like a small planet, which keeps the horizon below the middle of the screen.
export const curve = (x, z) => -0.0017 * Math.max(0, Math.hypot(x, z - CAMERA_Z) - 16) ** 2;

export const heightAt = (x, z, lift = 0) => hills(x, z) * (1 + lift) + curve(x, z);

// Rows are spaced by distance from the camera, so the land has the same detail everywhere on screen.
export function landSpot(across, away) {
  const d = NEAREST * (FARTHEST / NEAREST) ** away;
  const turn = (across - 0.5) * 1.72;
  return [Math.sin(turn) * d, CAMERA_Z - Math.cos(turn) * d];
}

export function slopeAt(x, z, step) {
  const dx = (heightAt(x + step, z) - heightAt(x - step, z)) / (2 * step);
  const dz = (heightAt(x, z + step) - heightAt(x, z - step)) / (2 * step);
  const n = Math.hypot(dx, 1, dz);
  return [-dx / n, 1 / n, -dz / n];
}

// Follows the lower foot down at once and up slowly, so a jump leaves the ground but a moved camera is corrected.
export class Footing {
  constructor() {
    this.level = GROUND;
    this.rested = 0;
    this.feet = [0, 1].map(() => ({ y: 0, high: 0, speed: 0 }));
  }

  step(dt, feet, metre) {
    const known = feet.filter((f) => f.sure > 0.5);
    const lowest = known.length ? Math.min(...known.map((f) => f.at[1])) : null;
    const gap = lowest === null ? 0 : lowest - this.level;
    const still = known.every((f) => Math.abs(f.at[1] - this.feet[feet.indexOf(f)].y) < 0.25 * metre * dt);
    this.rested = lowest !== null && still ? this.rested + dt : 0;
    if (lowest === null) this.level += (GROUND - this.level) * (1 - Math.exp(-dt * 0.8));
    else if (gap < 0) this.level += gap * (1 - Math.exp(-dt * 9));
    else if (this.rested > 0.35) this.level += gap * (1 - Math.exp(-dt * 3));
    this.level = clamp(this.level, -3.6, -1.1);

    const steps = [];
    feet.forEach((foot, i) => {
      const past = this.feet[i];
      const high = (foot.at[1] - this.level) / metre;
      past.speed += ((foot.at[1] - past.y) / (dt * metre) - past.speed) * (1 - Math.exp(-dt * 25));
      past.y = foot.at[1];
      if (foot.sure < 0.5) { past.high = 0; return; }
      past.high = Math.max(past.high, high);
      if (high < 0.045 && past.high > 0.09) {
        steps.push({ at: foot.middle, strength: clamp(0.25 + past.high * 1.8, 0.3, 1) });
        past.high = 0;
      }
    });
    return steps;
  }
}
