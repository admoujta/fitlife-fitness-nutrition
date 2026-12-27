import { movements, poseAt } from './motions.js';
import { projection, frames, toScreen, equipment } from './projection.js';
// FitLife original low-poly figure, model units in the rest pose.
// +X right, +Y down, +Z toward the viewer. Each ring is [y, x, z, radiusX, radiusZ].
const vertices = [];
const faces = [];
const TAU = 2 * Math.PI;
const legacy = { curl: 'Biceps Curl', front_raise: 'Front Raise', lateral_raise: 'Lateral Raise' };
export const poses = Object.keys(movements);
function clip({ motion, hammer }) {
  if (motion === 'curl' && hammer) return 'Hammer Curl';
  return Object.hasOwn(movements, motion)
    ? motion
    : Object.hasOwn(legacy, motion)
      ? legacy[motion]
      : undefined;
}

function shell(group, rings, { sides = 10, side = 1, bone, back, carve } = {}) {
  const start = vertices.length;
  for (const [y, x, z, rx, rz] of rings) {
    for (let i = 0; i < sides; i++) {
      const angle = (i * TAU) / sides;
      const dx = Math.sin(angle);
      const dz = Math.cos(angle);
      const relief = carve ? carve(dx, dz, y) : 0;
      const part =
        bone || (group === 'Legs' && sides === 12 ? (y <= 153 ? 'thigh' : y <= 205 ? 'shin' : 'foot') : null);
      const center =
        part === 'arm'
          ? 28 + ((y - 46) * 7) / 34
          : part === 'forearm'
            ? 35 + ((y - 80) * 10) / 31
            : part === 'thigh'
              ? 11 + ((y - 105) * 3) / 48
              : part === 'shin'
                ? 14 + ((y - 153) * 4) / 52
                : part === 'foot'
                  ? 18
                  : 0;
      const vertical =
        part === 'arm'
          ? y - 46
          : part === 'forearm'
            ? ((y - 80) * 33) / 31
            : part === 'thigh'
              ? y - 105
              : part === 'shin'
                ? ((y - 153) * 48) / 52
                : part === 'foot'
                  ? (y - 205) * 0.75
                  : y - 77;
      const joint = part === 'thigh' && y === 153 ? 'knee' : part === 'forearm' && y >= 110 ? 'hand' : part;
      vertices.push({
        frame: part ? joint + side : y <= 28 ? 'head' : y <= 77 ? 'upper' : 'lower',
        u: (x - center) * side + rx * dx,
        v: joint === 'knee' ? 0 : vertical,
        w: z + rz * dz + relief,
        x: x * side + rx * dx,
        y,
        z: z + rz * dz + relief,
      });
    }
  }
  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < sides; i++) {
      const a = start + row * sides + i;
      const b = start + row * sides + ((i + 1) % sides);
      const rear = Math.cos(((i + 0.5) * TAU) / sides) < 0;
      const zone = rear && back ? back : group;
      const y = rings[row][0];
      const muscle =
        group === 'Legs'
          ? sides === 16
            ? rear
              ? 'Glutes'
              : 'Legs'
            : y < 153
              ? rear
                ? 'Hamstrings'
                : 'Quads'
              : y < 205
                ? rear
                  ? 'Calves'
                  : 'Legs'
                : ''
          : zone === 'Core' && Math.abs(Math.sin(((i + 0.5) * TAU) / sides)) > 0.78
            ? 'Obliques'
            : zone;
      faces.push({ indices: [a, b, b + sides, a + sides], group: zone, muscle });
    }
  }
}

// Crown, jaw, neck, rib cage and abdomen. Slight ridges mark the midline.
shell(
  '',
  [
    [0, 0, -1, 0, 0],
    [1, 0, -1, 6, 6],
    [5, 0, -1, 10, 10],
    [13, 0, 0, 10, 11],
    [16, 0, 0, 9, 10],
    [23, 0, 3, 7, 8],
    [27, 0, 6, 4, 5],
    [28, 0, 6, 0, 0],
  ],
  { sides: 12 },
);
shell('', [
  [16, 0, -2, 6, 7],
  [30, 0, -1, 7, 7],
  [36, 0, 0, 11, 9],
]);
const carve = (x, z) => (Math.abs(x) < 0.01 ? -2 * z : 0);
shell(
  'Chest',
  [
    [30, 0, 0, 7, 7],
    [38, 0, 0, 27, 13],
    [46, 0, 0, 28, 16],
    [55, 0, 1, 25, 16],
    [60, 0, 0, 23, 13],
  ],
  { back: 'Back', sides: 16, carve },
);
shell(
  'Core',
  [
    [60, 0, 0, 23, 13],
    [67, 0, 0, 21, 13],
    [68, 0, 0, 20, 12],
    [76, 0, 0, 18, 13],
    [77, 0, 0, 18, 12],
    [85, 0, 0, 17, 12],
    [90, 0, 0, 18, 12],
    [95, 0, 0, 20, 13],
  ],
  { back: 'Back', sides: 16, carve },
);
shell(
  'Legs',
  [
    [95, 0, 0, 20, 13],
    [103, 0, -1, 21, 14],
    [111, 0, -1, 17, 11],
    [116, 0, 0, 7, 7],
    [117, 0, 0, 0, 0],
  ],
  { sides: 16, carve },
);

for (const side of [-1, 1]) {
  shell(
    'Shoulders',
    [
      [37, 26, 0, 0, 0],
      [39, 27, 0, 6, 8],
      [45, 28, 0, 10, 11],
      [51, 29, 0, 10, 10],
      [58, 30, 0, 7, 8],
      [59, 30, 0, 0, 0],
    ],
    { side, bone: 'arm' },
  );
  shell(
    'Biceps',
    [
      [48, 29, 0, 3, 4],
      [58, 30, 0, 7, 8],
      [65, 32, 0, 8, 10],
      [75, 34, 0, 6, 7],
      [80, 35, 0, 5, 5],
      [84, 35, 0, 0, 0],
    ],
    { side, bone: 'arm', back: 'Triceps' },
  );
  shell(
    'Arms',
    [
      [75, 35, 0, 0, 0],
      [80, 35, 0, 5, 5],
      [87, 38, 1, 7, 7],
      [97, 41, 3, 5, 5],
      [106, 44, 4, 3, 4],
      [110, 45, 4, 4, 6],
      [118, 47, 4, 3, 5],
      [122, 47, 5, 0, 0],
    ],
    { side, bone: 'forearm' },
  );
  shell(
    'Legs',
    [
      [99, 11, -1, 8, 10],
      [107, 11, -1, 11, 14],
      [121, 12, 0, 12, 14],
      [135, 13, 1, 10, 11],
      [148, 14, 1, 7, 8],
      [153, 14, 2, 7, 8],
      [158, 14, 1, 6, 7],
      [170, 15, -2, 8, 10],
      [179, 16, -2, 7, 8],
      [195, 17, -2, 4, 5],
      [205, 18, -2, 4, 5],
      [209, 18, 2, 5, 9],
      [214, 19, 6, 6, 13],
      [217, 19, 6, 6, 13],
      [217, 19, 6, 0, 0],
    ],
    { side, sides: 12 },
  );
}

const steel = ['#394366', '#505E84', '#697AA4', '#8397C0', '#ABBDE1', '#DAE5FF'];
const lime = ['#426E19', '#548E23', '#71B629', '#8FDC37', '#AAFF45', '#DBFF9F'];
const cyan = ['#126380', '#0784AA', '#05A1C2', '#00C4E8', '#00D9FF', '#9AF1FF'];

export function paintFor(group, primary, secondary = []) {
  if (!group) return steel;
  if (Array.isArray(primary) && primary.includes(group)) return lime;
  if (
    primary === group ||
    primary === 'Full Body' ||
    (primary === 'Arms' && (group === 'Biceps' || group === 'Triceps'))
  )
    return lime;
  if (secondary.includes(group) || (primary === 'Cardio' && group === 'Legs')) return cyan;
  return steel;
}

const graphite = ['#1A233E', '#202D49', '#303D5B', '#394B70', '#495C83', '#758BB0'];
const violet = ['#493489', '#57409B', '#6A4FBA', '#8365D8', '#A98BF3', '#D8C3FD'];
const materials = { grip: steel, frame: steel, plate: violet, pad: graphite, cable: violet };

function projectBody(camera, pose, project) {
  if (pose) {
    const bones = frames(pose);
    return vertices.map((vertex) => toScreen(bones[vertex.frame], vertex, project));
  }
  const { yaw = 0, zoom = 1, panX = 0, panY = 0 } = camera;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  return vertices.map(({ x, y, z }) => {
    const depth = z * cos - x * sin;
    const scale = (zoom * 560) / (560 - depth);
    const screenX = 120 + panX + scale * (x * cos + z * sin);
    const screenY = 120 + panY + scale * (y - 109);
    return { x: screenX, y: screenY, z: depth, point: screenX.toFixed(1) + ',' + screenY.toFixed(1) };
  });
}

export function projectMesh(camera = {}) {
  const name = clip(camera);
  return projectBody(camera, name && poseAt(name, camera.phase), name && projection(name, camera));
}

export function renderMesh(camera, muscle, secondary, hitTest = true) {
  const name = clip(camera),
    demo = movements[name];
  const project = name && projection(name, camera);
  const pose = name && poseAt(name, camera.phase);
  const points = projectBody(camera, pose, project);
  const layers = new Map(),
    visible = [];
  function draw(a, b, c, d, group) {
    // Cross two diagonals to avoid degenerate normals at the poles.
    const x = c.x - a.x,
      y = c.y - a.y,
      z = c.z - a.z;
    const u = d.x - b.x,
      v = d.y - b.y,
      w = d.z - b.z;
    const nz = x * v - y * u;
    if (nz <= 0) return;
    const nx = (y * w - z * v) * (camera.zoom || 1);
    const ny = (z * u - x * w) * (camera.zoom || 1);
    const light = (0.69 * nz - 0.48 * nx - 0.52 * ny) / Math.sqrt(nx * nx + ny * ny + nz * nz);
    const shade = Math.max(0, Math.min(5, Math.round(1.35 + light * 3.6)));
    const palette =
      materials[group] || paintFor(group, demo?.primary || muscle, demo?.secondary || secondary);
    const fill = palette[shade];
    // Batch faces of similar depth to keep the native view count low.
    const layer = Math.floor((a.z + b.z + c.z + d.z) / (demo ? 32 : 16));
    const key = layer + fill;
    if (!layers.has(key)) layers.set(key, { key, layer, fill, path: '', faces: hitTest ? [] : null });
    const batch = layers.get(key);
    batch.path += 'M' + a.point + 'L' + b.point + ' ' + c.point + ' ' + d.point + 'Z';
    if (hitTest) batch.faces.push({ group, corners: [a, b, c, d] });
  }
  for (const face of faces) {
    const [a, b, c, d] = face.indices;
    draw(points[a], points[b], points[c], points[d], demo ? face.muscle : face.group);
  }
  if (pose) equipment(pose.props, project, draw);
  const paths = Array.from(layers.values()).sort((a, b) => a.layer - b.layer);
  if (hitTest) for (const batch of paths) visible.push(...batch.faces);
  return { paths, visible };
}

export function pickGroup(visible, x, y) {
  // Hit-test the frontmost polygon in draw order.
  for (let i = visible.length - 1; i >= 0; i--) {
    const { group, corners } = visible[i];
    let inside = false;
    for (let j = 0; j < 4; j++) {
      const a = corners[j],
        b = corners[(j + 1) % 4];
      if (a.y > y !== b.y > y && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) inside = !inside;
    }
    if (inside) return group;
  }
  return '';
}
