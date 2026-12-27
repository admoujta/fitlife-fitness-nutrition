// World coordinates: right, up, forward. The floor is y = 0.
// Segment lengths match the proportions of FitLife's anatomical mesh.
export const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
export const sides = [-1, 1];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
export const offset = (a, v, d) => add(a, mul(v, d));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (v) => Math.sqrt(dot(v, v));
export const unit = (v) => mul(v, 1 / (norm(v) || 1));
export const rad = (degrees) => (degrees * Math.PI) / 180;
export const sin = (angle) => Math.sin(rad(angle));
export const cos = (angle) => Math.cos(rad(angle));
export const mix = (a, b, t) => offset(a, sub(b, a), t);
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const ease = (x) => (1 - cos(180 * clamp(x))) / 2;
export const ramp = (t, a, b) => ease((t - a) / (b - a));
export const pulse = (t) => ease(1 - Math.abs(2 * t - 1));
export const repeat = (t) => t - Math.floor(t);

// Resolve a hinge in the plane defined by a target and a preferred bend direction.
// Keeping both radii constant prevents the limb from stretching at the extremes.
function hinge(root, target, pole, a, b) {
  const delta = sub(target, root),
    length = norm(delta);
  const axis = length > 1e-6 ? unit(delta) : Y;
  const d = clamp(length, Math.abs(a - b) + 0.001, a + b);
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  let bend = offset(pole, axis, -dot(pole, axis));
  if (norm(bend) < 0.001) bend = cross(axis, Math.abs(axis[0]) < 0.9 ? X : Y);
  return [offset(offset(root, axis, along), unit(bend), h), offset(root, axis, d)];
}

export function body(hips = [0, 105, 0], pitch = 0, bend = 0, lateral = false) {
  const up = (a) => [0, cos(a), sin(a)];
  const width = lateral ? [0, sin(pitch), -cos(pitch)] : X;
  const base = up(pitch),
    chest = up(pitch + bend);
  const waist = offset(hips, base, 28),
    neck = offset(waist, chest, 31);
  const pose = { hips, waist, neck, width, base, chest, front: cross(width, chest), limbs: [], props: [] };
  for (const s of sides) {
    pose.limbs.push({ s, hip: offset(hips, width, s * 12), shoulder: offset(neck, width, s * 28) });
  }
  return pose;
}
export function arm(limb, target, pole = [limb.s * 0.45, 0, -1]) {
  [limb.elbow, limb.hand] = hinge(limb.shoulder, target, pole, 34, 33);
}
export function reach(limb, upper, lower) {
  limb.elbow = offset(limb.shoulder, unit(upper), 34);
  limb.hand = offset(limb.elbow, unit(lower), 33);
}
// Angles measured from the downward vertical in a sagittal plane.
export const direction = (angle, out = 0) => [out, -cos(angle), sin(angle)];
export function foot(
  limb,
  ankle,
  angle = 0,
  axis = [0, sin(angle), cos(angle)],
  up = [0, cos(angle), -sin(angle)],
) {
  limb.ankle = ankle;
  limb.sole = axis;
  limb.instep = up;
  limb.toe = offset(offset(ankle, axis, 17), up, -9);
}
export function leg(limb, target, angle = 0, pole = Z) {
  const [knee, ankle] = hinge(limb.hip, target, pole, 48, 48);
  limb.knee = knee;
  foot(limb, ankle, angle);
}
export function stride(limb, thigh, shin, angle = 0) {
  limb.knee = offset(limb.hip, direction(thigh), 48);
  foot(limb, offset(limb.knee, direction(shin), 48), angle);
}
export function rod(pose, a, b, r = 2, kind = 'frame', width = 0) {
  pose.props.push({ a, b, r, kind, width });
}
export function pad(pose, a, b, width, r = 4) {
  rod(pose, a, b, r, 'pad', width);
}
export function handle(pose, center, axis = X, bar = false, plateRadius = 19) {
  const end = bar ? 86 : 14,
    radius = bar ? plateRadius : 7,
    start = bar ? 72 : 8;
  rod(pose, offset(center, axis, -end), offset(center, axis, end), 1.8, 'grip');
  for (const s of sides)
    rod(pose, offset(center, axis, s * start), offset(center, axis, s * end), radius, 'plate');
}
export const middle = (p) => mix(p.limbs[0].hand, p.limbs[1].hand, 0.5);
export function bench(pose, center, height, depth, width = 34) {
  const [x, , z] = center;
  pad(pose, [x, height - 4, z - depth / 2], [x, height - 4, z + depth / 2], width);
  for (const s of sides) {
    const base = [x, 2, z + depth * 0.37 * s];
    rod(pose, base, [x, height - 6, base[2]], 3);
    rod(pose, offset(base, X, -width * 0.48), offset(base, X, width * 0.48));
  }
}
