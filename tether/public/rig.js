const pair = (names) => names.flatMap((name) => [0, 1].map((side) => name + side));
const FINGER_BONES = [0, 1, 2, 3, 4].flatMap((f) => [0, 1, 2].map((b) => [f, b]));

export const BONES = [
  'pelvis', 'waist', 'chest', 'neck', 'head',
  ...pair(['shoulder', 'upperArm', 'lowerUpperArm', 'forearm', 'lowerForearm', 'palm', 'thigh', 'lowerThigh', 'calf', 'foot']),
  ...[0, 1].flatMap((side) => FINGER_BONES.map(([f, b]) => `finger${side}${f}${b}`)),
  ...pair(['bud']),
];
export const BONE = Object.fromEntries(BONES.map((name, i) => [name, i]));
export const BONE_TEXELS = 5;
