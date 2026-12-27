import { movements, poseAt } from './motions.js';
import { X, Y, add, sub, offset, mul, unit, cross, dot, norm, rad } from './skeleton.js';

// Expose the underside of floor holds and the top of the chest on a bench.
const elevation = {
  'Push-up': -0.23,
  Plank: -0.27,
  'Bird-dog': -0.22,
  'Glute Bridge': -0.23,
  'Side Plank': 0.36,
  'Bench Press': 0.32,
  'Dumbbell Bench Press': 0.32,
  'Dumbbell Fly': 0.35,
  'Dead Bug': 0.27,
};
const bounds = new Map();
// Compute a single orbit envelope per clip. It must not breathe with the pose.
export function framing(name) {
  if (bounds.has(name)) return bounds.get(name);
  let bottom = 0,
    top = 0,
    minZ = Infinity,
    maxZ = -Infinity;
  const samples = [];
  function include(pos, r) {
    minZ = Math.min(minZ, pos[2] - r);
    maxZ = Math.max(maxZ, pos[2] + r);
    bottom = Math.min(bottom, pos[1] - r);
    top = Math.max(top, pos[1] + r);
    samples.push([pos, r]);
  }
  for (let i = 0; i < 32; i++) {
    const p = poseAt(name, i / 32);
    include(offset(p.neck, p.chest, 32), 16);
    include(p.hips, 22);
    for (const l of p.limbs) {
      include(l.shoulder, 11);
      include(l.elbow, 8);
      include(l.hand, 11);
      include(l.knee, 11);
      include(l.ankle, 9);
      include(l.toe, 6);
    }
    for (const { a, b, r, width } of p.props) {
      include(a, Math.max(r, width / 2));
      include(b, Math.max(r, width / 2));
    }
  }
  const z = (minZ + maxZ) / 2,
    y = (top + bottom) / 2;
  let radius = 0;
  for (const [pos, r] of samples) radius = Math.max(radius, Math.hypot(pos[0], pos[2] - z) + r);
  const scale = 107 / Math.max(radius, (top - bottom) * 0.5 + radius * 0.09);
  const result = { y, z, scale };
  bounds.set(name, result);
  return result;
}

export function projection(
  name,
  { yaw = rad(movements[name].view), zoom = 1, panX = 0, panY = 0 } = {},
  flat = false,
) {
  const { y, z, scale } = framing(name);
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    e = flat ? 0 : (elevation[name] ?? 0.115);
  const tilt = Math.sqrt(1 - e * e);
  return (px, py, pz) => {
    const side = px * c + (pz - z) * s,
      forward = (pz - z) * c - px * s;
    const depth = forward * tilt + (py - y) * e;
    const size = zoom * scale * (flat ? 1 : 1350 / (1350 - depth));
    const x = 120 + panX + side * size,
      screenY = 120 + panY + ((y - py) * tilt + forward * e) * size;
    return { x, y: screenY, z: depth * scale, point: x.toFixed(1) + ',' + screenY.toFixed(1) };
  };
}

// Keep the same reference plane throughout each movement. Switching axes
// mid-rep twists the mesh when an arm passes the shoulder line.
function segment(start, end, width, normal) {
  const down = unit(sub(end, start));
  const right = unit(normal ? cross(normal, down) : offset(width, down, -dot(down, width)));
  return { start, right, down, forward: cross(down, right) };
}
export function frames(p) {
  const upper = { start: p.waist, right: p.width, down: mul(p.chest, -1), forward: p.front };
  const lower = { start: p.waist, right: p.width, down: mul(p.base, -1), forward: cross(p.width, p.base) };
  const head = p.headUp
    ? {
        start: offset(p.neck, p.headUp, -31),
        right: p.width,
        down: mul(p.headUp, -1),
        forward: cross(p.width, p.headUp),
      }
    : upper;
  const bones = { upper, lower, head };
  for (const l of p.limbs) {
    for (const [part, a, b] of [
      ['arm', l.shoulder, l.elbow],
      ['forearm', l.elbow, l.hand],
      ['thigh', l.hip, l.knee],
      ['shin', l.knee, l.ankle],
    ]) {
      bones[part + l.s] = segment(a, b, p.width, part.endsWith('arm') && p.armNormal);
    }
    // Orient the kneecap halfway between femur and tibia. A rigid end ring
    // would stick through the shin during deep flexion.
    const bisector = add(bones['thigh' + l.s].down, bones['shin' + l.s].down);
    bones['knee' + l.s] = segment(l.knee, add(l.knee, bisector), p.width);
    const wrist = bones['forearm' + l.s];
    if (l.palm) {
      const down = unit(add(mul(wrist.down, 1 - l.palm), [0, 0, l.palm]));
      const right = unit(cross(down, X));
      bones['hand' + l.s] = { start: offset(l.hand, down, -33), right: X, down, forward: right };
    } else bones['hand' + l.s] = wrist;
    bones['foot' + l.s] = {
      start: l.ankle,
      right: cross(l.instep, l.sole),
      down: mul(l.instep, -1),
      forward: l.sole,
    };
  }
  return bones;
}
export function toScreen(frame, vertex, project) {
  const { start, right, down, forward } = frame;
  const { u, v, w } = vertex;
  return project(
    start[0] + u * right[0] + v * down[0] + w * forward[0],
    start[1] + u * right[1] + v * down[1] + w * forward[1],
    start[2] + u * right[2] + v * down[2] + w * forward[2],
  );
}

// Cylinders follow the actual grip/pulley endpoints. Pads are rectangular prisms.
const ring = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)]);
const square = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
export function equipment(props, project, draw) {
  for (const { a, b, r, kind, width } of props) {
    const axis = unit(sub(b, a));
    if (!norm(axis)) continue;
    const tangent = unit(cross(axis, Math.abs(axis[0]) > 0.95 ? Y : X));
    const across = mul(cross(tangent, axis), width ? width / 2 : r);
    const height = mul(tangent, r);
    const section = width || kind === 'cable' ? square : ring;
    const projectPoint = (v) => project(...v);
    const ends = [projectPoint(a), projectPoint(b)];
    let prevA, prevB;
    for (let i = 0; i <= section.length; i++) {
      const [x, y] = section[i % section.length];
      const delta = add(mul(across, x), mul(height, y));
      const A = projectPoint(add(a, delta)),
        B = projectPoint(add(b, delta));
      if (i) {
        draw(prevA, A, B, prevB, kind);
        draw(ends[0], A, prevA, ends[0], kind);
        draw(ends[1], prevB, B, ends[1], kind);
      }
      prevA = A;
      prevB = B;
    }
  }
}
