import {
  X,
  Y,
  Z,
  offset,
  add,
  mul,
  sub,
  mix,
  unit,
  cos,
  sin,
  cross,
  clamp,
  ease,
  ramp,
  pulse,
  repeat,
  body,
  arm,
  reach,
  direction,
  leg,
  foot,
  stride,
  rod,
  pad,
  handle,
  middle,
  bench,
} from './skeleton.js';

// Stable catalogue names work with already populated databases and old guide.motion values.
const lower = ['Départ', 'Descente', 'Point bas', 'Remontée'];
const raise = ['Départ', 'Montée', 'Point haut', 'Retour'];
const pull = ['Départ', 'Tirage', 'Contraction', 'Retour'];
const push = ['Départ', 'Poussée', 'Extension', 'Retour'];
const alternate = ['Départ', 'Premier côté', 'Centre', 'Autre côté'];
const hold = ['Placement', 'Maintien', 'Stabilisation', 'Retour'];
const steps = ['Contact', 'Appui', 'Passage', 'Retour'];
const plan = (pose, primary, secondary, phases, view = 56, ms = 3600) => ({
  pose,
  primary: primary.split(' '),
  secondary: secondary.split(' '),
  phases,
  view,
  ms,
});
export const movements = {
  Burpee: plan(
    burpee,
    'Quads Glutes Chest',
    'Core Shoulders Calves',
    ['Départ', 'Accroupi', 'Jambes en arrière', 'Planche', 'Retour des pieds', 'Pieds ramenés'],
    72,
    5100,
  ),
  'Push-up': plan((t) => prone(t, false), 'Chest', 'Shoulders Triceps Core', lower, 62),
  Squat: plan((t) => squat(t, false), 'Quads Glutes', 'Hamstrings Core', lower),
  'Bench Press': plan((t) => press(t, 'bar'), 'Chest', 'Shoulders Triceps', lower, 42),
  Deadlift: plan((t) => lift(t, 'floor'), 'Back Glutes', 'Quads Hamstrings Core Arms', raise, 112, 4200),
  'Pull-up': plan(pullUp, 'Back', 'Biceps Arms Core', pull, 150),
  Plank: plan((t) => prone(t, true), 'Core', 'Shoulders Glutes', hold, 72, 5600),
  Running: plan((t) => gait(t, true), 'Quads Hamstrings Glutes Calves', 'Core Shoulders', steps, 68, 1500),
  Lunges: plan(lunge, 'Quads Glutes', 'Hamstrings Core', alternate, 56, 6400),
  'Shoulder Press': plan(overheadPress, 'Shoulders', 'Triceps Core', push, 22),
  Crunch: plan(crunch, 'Core', 'Obliques', raise, 71),
  'Dumbbell Bench Press': plan((t) => press(t, 'dumbbells'), 'Chest', 'Shoulders Triceps', lower, 35),
  'Incline Dumbbell Press': plan((t) => press(t, 'incline'), 'Chest', 'Shoulders Triceps', lower, 46),
  'Dumbbell Fly': plan(
    (t) => press(t, 'fly'),
    'Chest',
    'Shoulders Biceps',
    ['Départ', 'Ouverture', 'Bras écartés', 'Fermeture'],
    24,
  ),
  'Bent-over Row': plan((t) => lift(t, 'row'), 'Back', 'Biceps Core Hamstrings', pull, 115),
  'One-arm Dumbbell Row': plan(singleRow, 'Back', 'Biceps Core', pull, 111),
  'Lat Pulldown': plan((t) => cableRow(t, true), 'Back', 'Biceps Arms', pull, 146),
  'Seated Cable Row': plan((t) => cableRow(t, false), 'Back', 'Biceps Core', pull, 117),
  'Lateral Raise': plan((t) => elevation(t, 'side'), 'Shoulders', 'Back Arms', raise, 10),
  'Front Raise': plan((t) => elevation(t, 'front'), 'Shoulders', 'Chest Core', raise, 59),
  'Reverse Fly': plan(
    (t) => elevation(t, 'rear'),
    'Shoulders Back',
    'Core Arms',
    ['Départ', 'Ouverture', 'Bras écartés', 'Retour'],
    133,
  ),
  'Biceps Curl': plan((t) => curl(t, 'supine'), 'Biceps', 'Arms', raise, 35),
  'Hammer Curl': plan((t) => curl(t, 'neutral'), 'Biceps Arms', 'Shoulders', raise, 52),
  'Barbell Curl': plan((t) => curl(t, 'bar'), 'Biceps', 'Arms Core', raise, 44),
  'Triceps Pushdown': plan((t) => extension(t, false), 'Triceps', 'Arms Core', push, 118),
  'Overhead Triceps Extension': plan((t) => extension(t, true), 'Triceps', 'Shoulders Core', push, 113),
  'Goblet Squat': plan((t) => squat(t, true), 'Quads Glutes', 'Core Biceps', lower, 45),
  'Leg Press': plan(legPress, 'Quads Glutes', 'Hamstrings Calves', push, 65, 4000),
  'Romanian Deadlift': plan(
    (t) => lift(t, 'romanian'),
    'Hamstrings Glutes',
    'Back Core Arms',
    lower,
    72,
    4200,
  ),
  'Calf Raise': plan(calfRaise, 'Calves', 'Core', raise, 115, 2800),
  'Glute Bridge': plan(bridge, 'Glutes', 'Hamstrings Core', raise, 71),
  'Step-up': plan(
    stepUp,
    'Quads Glutes',
    'Hamstrings Calves Core',
    ['Départ', 'Pied sur le banc', 'Montée', 'Debout', 'Descente', 'Retour'],
    58,
    5400,
  ),
  'Side Plank': plan(sidePlank, 'Obliques', 'Shoulders Glutes Core', hold, 80, 5600),
  'Bird-dog': plan((t) => opposites(t, false), 'Core', 'Back Glutes Shoulders', alternate, 61, 6200),
  'Dead Bug': plan((t) => opposites(t, true), 'Core', 'Obliques Shoulders', alternate, 62, 6200),
  Cycling: plan(
    cycle,
    'Quads Glutes',
    'Hamstrings Calves Core',
    ['Point haut', 'Poussée', 'Point bas', 'Retour'],
    70,
    2200,
  ),
  'Jump Rope': plan(
    rope,
    'Calves',
    'Arms Shoulders Quads',
    ['Au-dessus', 'Devant', 'Saut', 'Derrière'],
    38,
    1650,
  ),
  Walking: plan((t) => gait(t, false), 'Glutes Quads Calves', 'Hamstrings Core', steps, 59, 2300),
  'Rowing Machine': plan(
    rower,
    'Quads Back Glutes',
    'Biceps Core Hamstrings',
    ['Attaque', 'Jambes', 'Tronc', 'Tirage', 'Bras tendus', 'Retour'],
    72,
    4800,
  ),
};
export function poseAt(name, phase = 0) {
  return movements[name].pose(repeat(phase));
}

function plant(p, width = 15, z = 0) {
  for (const l of p.limbs) leg(l, [width * l.s, 9, z], 0, [(l.s * (width - 12)) / 32, 0, 1]);
}
function relaxed(p) {
  for (const l of p.limbs) reach(l, direction(-6, l.s * 0.11), direction(9, l.s * 0.09));
}
function squat(t, loaded) {
  const a = pulse(t),
    p = body([0, 104 - 44 * a, -32 * a], (loaded ? 23 : 33) * a);
  plant(p, loaded ? 23 : 20);
  for (const l of p.limbs) {
    if (loaded) arm(l, offset(offset(p.neck, p.front, 27), X, l.s * 7), [l.s * 0.25, -1, 0.4]);
    else reach(l, direction(8 + 82 * a, l.s * 0.12), direction(14 + 80 * a));
  }
  if (loaded) handle(p, middle(p), Y);
  return p;
}

function lift(t, kind) {
  const bent = kind === 'row' ? 1 : kind === 'floor' ? 1 - pulse(t) : pulse(t);
  const depth = kind === 'floor' ? 34 : kind === 'row' ? 13 : 21;
  const p = body([0, 104 - depth * bent, -43 * bent], bent * (kind === 'row' ? 56 : 66));
  plant(p);
  for (const l of p.limbs) {
    if (kind === 'row')
      arm(l, [l.s * 31, p.neck[1] - 66 + 39 * pulse(t), p.neck[2] + 3 - 15 * pulse(t)], [l.s * 0.25, 0, -1]);
    else {
      // Leave clearance over the front of the knee as the bar passes it.
      const barZ = 18 + (kind === 'floor' ? 7 * sin(180 * bent) : 0);
      const dz = barZ - p.neck[2];
      arm(l, [l.s * 29, p.neck[1] - Math.sqrt(67 ** 2 - dz ** 2 - 1), barZ]);
    }
  }
  handle(p, middle(p), X, true, kind === 'floor' ? 27 : 19);
  return p;
}

function lunge(t) {
  const u = repeat(2 * t),
    lead = t < 0.5 ? 1 : -1;
  const spread = ramp(u, 0, 0.32) - ramp(u, 0.68, 1),
    down = pulse(u);
  const p = body([0, 104 - 42 * down, 42 * down], 9 * down);
  for (const l of p.limbs) {
    const front = l.s === lead;
    const a = front ? 0 : -68 * spread;
    const step = front ? 82 * spread : 17 - 17 * cos(a) - 9 * sin(a);
    const lift = front
      ? 13 * (pulse(clamp(u / 0.32)) + pulse(clamp((u - 0.68) / 0.32)))
      : -17 * sin(a) + 9 * cos(a) - 9;
    leg(l, [l.s * 15, 9 + lift, step], a);
    arm(l, add(p.hips, [l.s * 20, 12, 8]), [l.s, 0, -1]);
  }
  return p;
}

function stepUp(t) {
  const lead = ramp(t, 0, 1 / 6) - ramp(t, 5 / 6, 1);
  const rise = ramp(t, 1 / 6, 0.5) - ramp(t, 0.5, 5 / 6);
  const trail = ramp(t, 0.25, 0.5) - ramp(t, 0.5, 0.75);
  const p = body([0, 104 + 37 * rise - 10 * sin(180 * rise), 48 * rise], 15 * sin(180 * rise));
  for (const l of p.limbs) {
    const d = l.s === 1 ? lead : trail;
    leg(l, [l.s * 14, 9 + 37 * d + 33 * sin(180 * d), 48 * ease(d)]);
    reach(l, direction(-l.s * 30 * sin(180 * rise)), direction(32 - l.s * 40 * sin(180 * rise)));
  }
  bench(p, [0, 0, 53], 37, 50, 60);
  return p;
}

function calfRaise(t) {
  const angle = -50 * pulse(t);
  const heel = 9 * cos(angle) - 17 * sin(angle),
    z = 17 - 17 * cos(angle) - 9 * sin(angle);
  const p = body([0, heel + 95, z]);
  for (const l of p.limbs) leg(l, [l.s * 14, heel, z], angle);
  relaxed(p);
  return p;
}

function legPress(t) {
  const p = body([0, 42, 0], -38);
  const track = [0, sin(38), cos(38)],
    slope = [0, cos(38), -sin(38)];
  const distance = 50 + 44 * pulse(t);
  const platform = offset(p.hips, track, distance + 13);
  pad(p, offset(p.hips, p.front, -17), add(offset(p.hips, p.front, -17), mul(p.chest, 89)), 45);
  bench(p, [0, 0, 2], 27, 42, 46);
  pad(p, offset(platform, slope, -29), offset(platform, slope, 29), 58);
  for (const l of p.limbs) {
    const mount = offset(p.hips, X, l.s * 35);
    rod(p, offset(mount, track, 25), offset(mount, track, 122), 2);
    rod(p, offset(platform, X, l.s * 27), offset(platform, X, l.s * 35), 3, 'grip');
    const ankle = offset(offset(l.hip, track, distance), X, 5 * l.s);
    leg(l, ankle, 0, [l.s * 0.12, 1, -0.3]);
    foot(l, l.ankle, 0, slope, mul(track, -1));
    arm(l, add(p.hips, [l.s * 26, 0, 8]), [l.s, 0, -1]);
  }
  return p;
}

// Equipment follows the grip. Do not attach the end of a cable to the moving weight stack.
function press(t, kind) {
  const incline = kind === 'incline',
    bar = kind === 'bar',
    fly = kind === 'fly',
    a = pulse(t);
  const p = body([0, 65, 0], incline ? -57 : -90);
  if (fly) p.armNormal = mul(Z, -1);
  bench(p, [0, 0, incline ? 6 : -32], 50, incline ? 30 : 119, 36);
  if (incline) {
    const pivot = offset(p.hips, p.front, -19);
    pad(p, pivot, offset(pivot, p.chest, 92), 36);
    rod(p, [0, 2, -60], offset(pivot, p.chest, 60), 3);
  }
  for (const l of p.limbs) {
    leg(l, [l.s * 21, 9, 68], 0, [l.s * 0.15, 1, 1]);
    if (fly) {
      const angle = 3 + 91 * a;
      reach(l, [l.s * sin(angle), cos(angle), 0.13], [l.s * sin(angle - 18), cos(angle - 18), -0.07]);
    } else {
      const x = bar ? 45 : 22 + (incline ? 33 : 37) * a;
      arm(
        l,
        [l.s * x, p.neck[1] + (bar ? 64 : 66) - (bar ? 45 : 31) * a, p.neck[2] + a * (incline ? 9 : 14)],
        [l.s * 0.8, -1, 0.66],
      );
    }
    if (!bar) handle(p, l.hand, fly ? Z : X);
  }
  if (bar) handle(p, middle(p), X, true);
  return p;
}

function pullUp(t) {
  const a = pulse(t),
    p = body([0, 112 + 47 * a, 0], -6 * a);
  p.armNormal = Z;
  for (const l of p.limbs) {
    arm(l, [l.s * 43, 234, 15], [l.s * 0.23, -1, -0.2]);
    stride(l, 3, -31, -40);
  }
  rod(p, [-63, 234, 15], [63, 234, 15], 2.4, 'grip');
  return p;
}

function overheadPress(t) {
  const a = pulse(t),
    p = body();
  plant(p);
  p.armNormal = Z;
  for (const l of p.limbs) {
    arm(l, [l.s * (58 - 36 * a), 178 + 52 * a, 8 - 5 * a], [l.s, -1, 0.3]);
    handle(p, l.hand);
  }
  return p;
}
function elevation(t, kind) {
  const rear = kind === 'rear',
    front = kind === 'front';
  const a = pulse(t),
    p = rear ? body([0, 91, -31], 68) : body();
  plant(p);
  if (!front) p.armNormal = Z;
  for (const l of p.limbs) {
    const s = l.s;
    if (front) reach(l, direction(85 * a, s * 0.1), direction(12 + 85 * a, s * 0.1));
    else {
      const angle = (rear ? 4 : 8) + (rear ? 79 : 78) * a;
      reach(
        l,
        [s * sin(angle), -cos(angle), rear ? -0.23 : 0.08],
        [s * sin(angle - 5), -cos(angle - 5), 0.24],
      );
    }
    handle(p, l.hand, front ? X : Z);
  }
  return p;
}
function curl(t, kind) {
  const a = pulse(t),
    p = body();
  plant(p);
  for (const l of p.limbs) {
    const bar = kind === 'bar',
      neutral = kind === 'neutral';
    reach(
      l,
      direction(bar ? 7 : 0, l.s * (bar ? 0.09 : 0.19)),
      direction((bar ? 19 : 10) + (neutral ? 112 : 120) * a, l.s * (neutral ? -0.04 : bar ? 0 : 0.07)),
    );
    if (!bar) handle(p, l.hand, neutral ? unit(cross(X, sub(l.hand, l.elbow))) : X);
  }
  if (kind === 'bar') handle(p, middle(p), X, true);
  return p;
}
function extension(t, overhead) {
  const a = pulse(t),
    p = body([0, 104, 0], overhead ? 0 : 8);
  plant(p);
  for (const l of p.limbs) {
    if (overhead) {
      reach(l, direction(195, -l.s * 0.37), direction(296 - 109 * a, -l.s * 0.37));
    } else reach(l, direction(17, -l.s * 0.15), direction(112 - 94 * a, -l.s * 0.1));
  }
  const grip = middle(p);
  if (overhead) handle(p, grip, unit(sub(grip, mix(p.limbs[0].elbow, p.limbs[1].elbow, 0.5))));
  else {
    rod(p, offset(grip, X, -29), offset(grip, X, 29), 2, 'grip');
    tower(p, 73, 223, grip);
  }
  return p;
}

function singleRow(t) {
  const p = body([0, 104, 0], 76);
  bench(p, [-19, 0, 19], 49, 122, 32);
  for (const l of p.limbs) {
    if (l.s < 0) {
      stride(l, 0, -90, -80);
      arm(l, [-25, 54, 64]);
    } else {
      leg(l, [25, 9, -3]);
      const a = pulse(t);
      arm(l, [36, p.neck[1] - 66 + 44 * a, 59 - 39 * a], [0.2, 0, -1]);
      handle(p, l.hand, Z);
    }
  }
  return p;
}
function tower(p, z, y, grip) {
  rod(p, [0, 1, z], [0, y, z], 3);
  const pulley = [0, y, z - 18];
  rod(p, [0, y, z], pulley);
  rod(p, offset(pulley, X, -3), offset(pulley, X, 3), 6, 'plate');
  rod(p, pulley, grip, 1, 'cable');
}
function cableRow(t, high) {
  const a = pulse(t),
    p = body([0, high ? 64 : 42, 0], high ? -10 : -3);
  if (high) p.armNormal = Z;
  bench(p, [0, 0, 2], p.hips[1] - 15, 44, 40);
  for (const l of p.limbs) {
    if (high) {
      leg(l, [l.s * 15, 9, 54]);
      arm(l, [l.s * 47, p.neck[1] + 60 - 60 * a, 16], [l.s * 0.85, -1, -0.6]);
    } else {
      leg(l, [l.s * 13, 18, 87], 26, Y);
      arm(l, [l.s * 14, p.neck[1] - 12 - 18 * a, 60 - 42 * a], [l.s * 0.55, -1, -0.9]);
    }
  }
  const grip = middle(p),
    width = high ? 59 : 17;
  rod(p, offset(grip, X, -width), offset(grip, X, width), 2, 'grip');
  tower(p, high ? 38 : 126, high ? 219 : 58, grip);
  return p;
}

// Floor exercises use a fixed contact (toes, shoulders or forearms).
function prone(t, hold) {
  const height = hold ? 38 + 1.2 * pulse(t) : 70 - 46 * pulse(t);
  const pitch = (Math.acos((height - 17) / 154) * 180) / Math.PI;
  const p = body([0, 17 + 95 * cos(pitch), -150 + 95 * sin(pitch)], pitch);
  for (const l of p.limbs) {
    leg(l, [l.s * 12, 17, -150], -90, [0, -1, 0]);
    if (hold) reach(l, [0, -1, 0], Z);
    else {
      arm(l, [l.s * 38, 5, 0], [l.s * 0.7, 0, -1]);
      l.palm = 1;
    }
  }
  return p;
}
function sidePlank(t) {
  const p = body([0, 46.8, 0], 71.7 - 1.6 * pulse(t), 0, true);
  for (const l of p.limbs) {
    // Stack the legs on the outer edges of the feet.
    const axis = unit([0, -0.38 - l.s * 0.075, -1]);
    l.knee = offset(l.hip, axis, 48);
    foot(l, offset(l.knee, axis, 48), 0, X, mul(axis, -1));
    if (l.s < 0) arm(l, [33, 5, l.shoulder[2]], [0, -1, 0]);
    else arm(l, offset(l.hip, p.width, 8), [-1, 1, 0]);
  }
  return p;
}
function bridge(t) {
  const a = 29 * pulse(t),
    p = body([0, 16 + 59 * sin(a), -59 + 59 * cos(a)], -90 - a);
  p.headUp = [0, 0, -1];
  for (const l of p.limbs) {
    leg(l, [l.s * 17, 9, 47], 0, Y);
    arm(l, [l.s * 36, 6, 6], [l.s, -0.2, 0]);
  }
  return p;
}
function crunch(t) {
  const p = body([0, 16, 0], -90, 32 * pulse(t));
  for (const l of p.limbs) {
    leg(l, [l.s * 15, 9, 66], 0, Y);
    arm(l, offset(offset(p.neck, X, -l.s * 13), p.front, 20), [l.s, 0, 1]);
  }
  return p;
}
function opposites(t, supine) {
  const p = supine ? body([0, 16, 0], -90) : body([0, 56, 0], 74);
  const active = t < 0.5 ? 1 : -1,
    a = pulse(repeat(2 * t));
  for (const l of p.limbs) {
    const hand = l.s === active ? a : 0,
      kick = l.s === active ? 0 : a;
    if (supine) {
      reach(l, direction(180 + 83 * hand), direction(177 + 83 * hand));
      stride(l, 176 - 80 * kick, 90 - 7 * kick, 53 - 34 * kick);
    } else {
      l.palm = 1 - hand;
      reach(l, direction(89 * hand), direction(6 + 83 * hand));
      stride(l, -87 * kick, -90 + 3 * kick, -166 + 60 * kick);
    }
  }
  return p;
}
function burpee(t) {
  const u = 1 - Math.abs(2 * t - 1);
  const fold = ramp(u, 0, 1 / 3),
    kick = ramp(u, 1 / 3, 0.9);
  const p = body(
    [0, 104 - 60 * fold + 6 * kick + 15 * sin(180 * kick), -25 * fold + 16 * kick],
    77 * fold - 7 * kick + 12 * sin(180 * kick),
  );
  for (const l of p.limbs) {
    leg(l, [l.s * (14 + 8 * fold - 10 * kick), 9 + 8 * kick + 22 * sin(180 * kick), -97 * kick], -90 * kick, [
      l.s * 0.4,
      0,
      1,
    ]);
    arm(l, [l.s * (35 - 5 * fold), 102 - 97 * fold, 19 + 24 * fold], [l.s * 0.45, 0, -1]);
    l.palm = fold;
  }
  return p;
}

// One cycle contains both steps. Walking has double support, running has flight.
function gait(t, run) {
  const period = run ? 0.36 : 0.59;
  const bounce = (1 - cos(720 * (t - (run ? 0.16 : 0.045)))) / 2;
  const p = body([0, run ? 90 + 10 * bounce : 98 + 5 * bounce, 0], run ? 12 : 4);
  for (const l of p.limbs) {
    const u = repeat(t + (l.s < 0 ? 0.5 : 0)),
      v = clamp((u - period) / (1 - period));
    const advance = 29,
      back = run ? 36 : 30;
    const z =
      advance -
      (advance + back) * clamp(u / period) +
      (advance + back) * ease(v) -
      (run ? 21 : 6) * sin(360 * v);
    const a = run ? -52 * sin(180 * v) : 14 * cos(360 * u) - 24 * sin(180 * v);
    // Roll from the heel to the toes while keeping the stance foot on the floor.
    const y = 9 * cos(a) + (a < 0 ? -17 : 7) * sin(a) + (run ? 47 : 12) * sin(180 * v);
    leg(l, [l.s * 11, y, z], a, [0, 0.5, 1]);
    const swing = -(run ? 43 : 27) * cos(360 * u);
    reach(l, direction(swing - 10, l.s * 0.07), direction(swing + (run ? 79 : 24)));
  }
  return p;
}
function cycle(t) {
  const p = body([0, 117, 0], 38);
  bench(p, [0, 0, 0], 102, 26, 28);
  const hub = [0, 39, 19];
  rod(p, [-15, 39, 19], [15, 39, 19], 14, 'plate');
  rod(p, hub, [0, 96, 0], 4);
  rod(p, hub, [0, 16, 89], 4);
  rod(p, [0, 1, 89], [0, 127, 89], 3);
  rod(p, [-28, 127, 89], [28, 127, 89], 2, 'grip');
  for (const l of p.limbs) {
    const angle = t * 360 + (l.s < 0 ? 180 : 0);
    const pedal = [l.s * 17, 39 + 22 * cos(angle), 19 + 22 * sin(angle)];
    rod(p, offset(hub, X, l.s * 17), pedal);
    rod(p, offset(pedal, Z, -9), offset(pedal, Z, 9), 2, 'grip');
    leg(l, add(pedal, [0, 11, -7]), 0, [l.s * 0.15, 0.5, 1]);
    arm(l, [l.s * 23, 127, 89], [l.s, -1, -1]);
  }
  return p;
}
function rope(t) {
  const jump = clamp(1 - ((t - 0.5) / 0.28) ** 2),
    bend = pulse(repeat(t * 2));
  const p = body([0, 104 + 11 * jump - 6 * bend, 0]);
  for (const l of p.limbs) {
    leg(l, [l.s * 13, 9 + 16 * jump, -8 * jump], -22 * jump);
    arm(l, [l.s * 55, p.neck[1] - 55 + 4 * cos(360 * t), 10 + 5 * sin(360 * t)], [l.s * 0.6, 0, -1]);
    rod(p, l.hand, offset(l.hand, X, l.s * 9), 2, 'grip');
  }
  const origin = middle(p);
  let previous;
  for (let i = 0; i <= 24; i++) {
    const a = (180 * i) / 24,
      d = 112 * sin(a);
    const next = add(origin, [-64 * cos(a), d * cos(360 * t), d * sin(360 * t)]);
    if (previous) rod(p, previous, next, 0.94, 'cable');
    previous = next;
  }
  return p;
}
function rower(t) {
  // Consecutive leg drive, trunk opening, arm pull. Reverse on recovery.
  const drive = ramp(t, 0, 0.3) - ramp(t, 0.76, 1);
  const open = ramp(t, 0.2, 0.42) - ramp(t, 0.65, 0.85);
  const pull = ramp(t, 0.34, 0.5) - ramp(t, 0.5, 0.67);
  const p = body([0, 42, 48 * (1 - drive)], 21 - 37 * open);
  rod(p, [0, 20, -24], [0, 20, 119], 4);
  rod(p, [-17, 5, 112], [17, 5, 112], 5);
  rod(p, [-17, 5, -18], [17, 5, -18], 5);
  for (const z of [-18, 112]) rod(p, [0, 5, z], [0, 20, z], 4);
  pad(p, [0, 24, p.hips[2] - 12], [0, 24, p.hips[2] + 12], 32);
  pad(p, [0, 7, 85], [0, 44, 107], 39, 3);
  rod(p, [-10, 53, 138], [10, 53, 138], 26, 'plate');
  rod(p, [0, 18, 114], [0, 53, 138], 4);
  for (const l of p.limbs) {
    leg(l, [l.s * 14, 20, 88], 54, [l.s * 0.12, 1, 0]);
    arm(l, [l.s * 19, p.neck[1] - 15 - 9 * pull, p.neck[2] + 64 - 37 * pull], [l.s * 0.5, -0.25, -1]);
  }
  const grip = middle(p);
  rod(p, offset(grip, X, -23), offset(grip, X, 23), 2, 'grip');
  rod(p, grip, [0, 72, 138], 1, 'cable');
  return p;
}
