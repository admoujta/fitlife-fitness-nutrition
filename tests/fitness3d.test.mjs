import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { movements, poseAt } from '../src/components/fitness/motions.js';
import { frames } from '../src/components/fitness/projection.js';
import { dot, norm, sub, middle } from '../src/components/fitness/skeleton.js';
import {
  dragCamera,
  dragIntent,
  initialCamera,
  padZoom,
  phaseIndex,
  speedOptions,
  stepPhase,
  tick,
} from '../src/components/fitness/player.js';
import { paintFor, pickGroup, poses, projectMesh, renderMesh } from '../src/components/fitness/mesh.js';
import { filterCatalogue } from '../src/screens/workouts/workoutValues.js';
import fitness from '../src/i18n/fitness.js';

test('tap selects visible anatomy, including the rear and zoomed views', () => {
  const front = renderMesh({}).visible;
  const back = renderMesh({ yaw: Math.PI }).visible;
  assert.equal(pickGroup(front, 126, 60), 'Chest');
  assert.equal(pickGroup(front, 116, 89), 'Core');
  assert.equal(pickGroup(front, 134, 151), 'Legs');
  assert.equal(pickGroup(front, 152, 76), 'Biceps');
  assert.equal(pickGroup(back, 152, 76), 'Triceps');
  assert.equal(pickGroup(back, 126, 60), 'Back');
  assert.equal(pickGroup(front, 1, 1), '');
  const zoom = renderMesh({ zoom: 2, panX: 30, panY: 90 }).visible;
  assert.equal(pickGroup(zoom, 162, 90), 'Chest');
});

test('rotation changes depth, closes the orbit and preserves finite coordinates', () => {
  const front = projectMesh();
  const side = projectMesh({ yaw: Math.PI / 2 });
  const complete = projectMesh({ yaw: 2 * Math.PI });
  assert.ok(front.length > 500);
  assert.notEqual(front[0].z, side[0].z);
  for (const [i, point] of front.entries()) {
    assert.ok(Math.abs(point.x - complete[i].x) < 1e-8);
    assert.ok(Math.abs(point.y - complete[i].y) < 1e-8);
    assert.ok(Math.abs(point.z - complete[i].z) < 1e-8);
  }
});

test('legacy arm clips articulate the arms without displacing the torso', () => {
  for (const motion of ['curl', 'front_raise', 'lateral_raise']) {
    const rest = projectMesh({ motion, phase: 0 });
    const active = projectMesh({ motion, phase: 0.5 });
    assert.deepEqual(rest.slice(0, 100), active.slice(0, 100));
    assert.notDeepEqual(rest, active);
    assert.deepEqual(rest, projectMesh({ motion, phase: 1 }));
  }
  assert.deepEqual(projectMesh({ motion: 'unknown', phase: 0.5 }), projectMesh());
});

test('primary and secondary shading are distinct and apply to grouped regions', () => {
  const base = paintFor('Back', 'Chest');
  const primary = paintFor('Chest', 'Chest');
  const secondary = paintFor('Triceps', 'Chest', ['Triceps']);
  assert.notDeepEqual(base, primary);
  assert.notDeepEqual(secondary, primary);
  assert.notDeepEqual(secondary, base);
  assert.deepEqual(paintFor('Triceps', 'Arms'), primary);
  assert.deepEqual(paintFor('Legs', 'Full Body'), primary);
});

test('catalogue filters combine equipment, favorites, groups and Arabic queries', () => {
  const records = [
    { name: 'Squat', display_name_fr: 'Squat', muscle_group: 'Legs', equipment: 'Bodyweight' },
    {
      name: 'Biceps Curl',
      display_name_fr: 'Curl biceps',
      muscle_group: 'Biceps',
      equipment: 'Dumbbells',
      is_favorite: true,
    },
  ];
  const t = (key) => fitness[key][1];
  assert.deepEqual(filterCatalogue(records, { search: 'القرفصاء' }, t), [records[0]]);
  assert.deepEqual(
    filterCatalogue(records, { search: 'curl', favorites: true, muscle: 'Arms', equipment: 'Dumbbells' }, t),
    [records[1]],
  );
  assert.deepEqual(filterCatalogue(records, { search: 'squat', favorites: true }, t), []);
});

test('projection benchmark, 360 frames with arm animation and changing yaw', (t) => {
  const samples = [];
  let batches = 0;
  for (let i = -30; i < 360; i++) {
    const camera = { yaw: (i * Math.PI) / 180, motion: 'curl', phase: i / 72 };
    const start = performance.now();
    const { paths, visible } = renderMesh(camera, 'Biceps');
    const elapsed = performance.now() - start;
    if (i >= 0) samples.push(elapsed);
    assert.ok(visible.length > 300);
    assert.ok(paths.length < 220);
    assert.ok(paths.every((batch) => !/NaN|Infinity/.test(batch.path)));
    batches += i < 0 ? 0 : paths.length;
  }
  samples.sort((a, b) => a - b);
  t.diagnostic(
    `p50 ${samples[180].toFixed(3)} ms, p95 ${samples[342].toFixed(3)} ms, mean batches ${(batches / 360).toFixed(1)}`,
  );
});

test('level filter combines with equipment and excludes missing guides', () => {
  const item = { name: 'Squat', equipment: 'Bodyweight', guide: { difficulty: 'beginner' } };
  const records = [item, { ...item, guide: null }, { ...item, equipment: 'Barbell' }];
  const filters = { search: '', equipment: 'Bodyweight', difficulty: 'beginner' };
  assert.deepEqual(
    filterCatalogue(records, filters, (s) => s),
    [item],
  );
});

const distance = (a, b) => norm(sub(a, b));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' ≠ ' + expected);
const sample = (name, t) => poseAt(name, t).limbs[1];

test('every seeded exercise has a different trajectory or grip', () => {
  const seed = new URL('../backend/workouts/management/commands/seed_exercises.py', import.meta.url);
  const names = [...readFileSync(seed, 'utf8').matchAll(/^    \("([^"]+)"/gm)].map((m) => m[1]);
  assert.equal(names.length, 39);
  assert.deepEqual([...poses].sort(), names.sort());
  const signatures = poses.map((name) =>
    JSON.stringify(
      [0, 0.25, 0.5, 0.75].map((t) => {
        const pose = poseAt(name, t);
        return [pose.limbs, pose.props];
      }),
    ),
  );
  assert.equal(new Set(signatures).size, names.length);
});

for (const motion of poses) {
  test('anatomy · ' + motion, () => {
    const { primary, secondary, phases } = movements[motion];
    assert.ok(primary.length && secondary.length);
    assert.ok(secondary.every((m) => !primary.includes(m)));
    assert.deepEqual(poseAt(motion, 0), poseAt(motion, 1));
    for (const label of phases) assert.ok(fitness[label]?.every(Boolean), label);
    const groups = new Set();
    let previous;
    for (let i = 0; i <= 120; i++) {
      const phase = i / 120;
      const p = poseAt(motion, phase);
      near(distance(p.hips, p.waist), 28);
      near(distance(p.waist, p.neck), 31);
      for (const l of p.limbs) {
        near(distance(l.hip, l.knee), 48);
        near(distance(l.ankle, l.knee), 48);
        near(distance(l.shoulder, l.elbow), 34);
        near(distance(l.hand, l.elbow), 33);
        assert.ok([l.hand, l.elbow, l.knee, l.ankle, l.toe].every((v) => v[1] >= -1e-6));
      }
      const bones = frames(p);
      for (const [key, bone] of Object.entries(bones)) {
        near(norm(bone.right), 1);
        near(norm(bone.forward), 1);
        if (previous) assert.ok(dot(previous[key].right, bone.right) > 0.75, key + ' twists at ' + i);
      }
      previous = bones;
      if (i % 10) continue;
      const camera = { motion, phase, yaw: phase * Math.PI * 2 };
      const { visible, paths } = renderMesh(camera);
      assert.ok(paths.length > 10 && paths.length < 300);
      for (const { group, corners } of visible) {
        groups.add(group);
        for (const { x, y } of corners) assert.ok(x > 0 && x < 240 && y > 0 && y < 240, 'clipped at ' + i);
      }
    }
    for (const name of [...primary, ...secondary]) assert.ok(groups.has(name), name);
    assert.equal(renderMesh({ motion }, null, null, false).visible.length, 0);
    assert.notDeepEqual(projectMesh({ motion }), projectMesh({ motion, phase: 1 / phases.length }));
  });
}

test('floor, bench, squat and traction contacts remain anchored', () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    for (const name of ['Squat', 'Goblet Squat', 'Deadlift', 'Glute Bridge', 'Bench Press']) {
      near(distance(sample(name, t).ankle, sample(name, 0).ankle), 0);
    }
    for (const name of ['Push-up', 'Pull-up']) near(distance(sample(name, t).hand, sample(name, 0).hand), 0);
    near(distance(sample('Calf Raise', t).toe, sample('Calf Raise', 0).toe), 0);
    for (const l of poseAt('Step-up', t).limbs) if (l.toe[2] >= 28) assert.ok(l.toe[1] >= 37 - 1e-6);
    if (t >= 1 / 6 && t <= 5 / 6) near(sample('Burpee', t).hand[1], 5);
    near(distance(poseAt('Glute Bridge', t).neck, poseAt('Glute Bridge', 0).neck), 0);
  }
  assert.ok(sample('Squat', 0.5).hip[1] < sample('Squat', 0).hip[1] - 35);
  assert.ok(sample('Pull-up', 0.5).shoulder[1] > 215);
  assert.ok(sample('Push-up', 0.5).shoulder[1] < 30);
  for (const name of ['Plank', 'Side Plank'])
    assert.ok(distance(poseAt(name, 0).hips, poseAt(name, 0.5).hips) < 2);
});

test('contralateral extensions, alternating lunges and distinct walking and running contacts', () => {
  for (const name of ['Bird-dog', 'Dead Bug']) {
    const [left, right] = poseAt(name, 0.25).limbs;
    const rest = poseAt(name, 0).limbs;
    near(distance(left.hand, rest[0].hand), 0);
    near(distance(right.ankle, rest[1].ankle), 0);
    assert.ok(distance(right.hand, rest[1].hand) > 60 && distance(left.ankle, rest[0].ankle) > 45);
  }
  assert.ok(sample('Lunges', 0.25).ankle[2] > sample('Lunges', 0.75).ankle[2] + 40);
  const contact = (l) => Math.min(l.toe[1], l.toe[1] - 24 * l.sole[1]) < 0.001;
  let flight = 0,
    double = 0;
  for (let i = 0; i < 200; i++) {
    const walking = poseAt('Walking', i / 200).limbs.filter(contact);
    assert.ok(walking.length >= 1);
    if (walking.length === 2) double++;
    if (!poseAt('Running', i / 200).limbs.some(contact)) flight++;
  }
  assert.ok(double && flight);
});

test('cables, crank, rope and sliding seat follow their own mechanisms', () => {
  for (let i = 0; i < 50; i++) {
    for (const name of ['Lat Pulldown', 'Seated Cable Row', 'Triceps Pushdown', 'Rowing Machine']) {
      const pose = poseAt(name, i / 50);
      const cable = pose.props.find((part) => part.kind === 'cable');
      near(Math.min(distance(cable.a, middle(pose)), distance(cable.b, middle(pose))), 0);
    }
    const [a, b] = poseAt('Cycling', i / 50).limbs;
    near(Math.hypot(a.ankle[1] - b.ankle[1], a.ankle[2] - b.ankle[2]), 44);
  }
  const jump = poseAt('Jump Rope', 0.5);
  const bottom = Math.min(...jump.props.map((prop) => prop.a[1]));
  assert.ok(bottom >= 0 && bottom < jump.limbs[0].toe[1]);
  const catchPose = poseAt('Rowing Machine', 0),
    drive = poseAt('Rowing Machine', 0.3);
  assert.ok(catchPose.hips[2] > drive.hips[2] + 40);
  assert.ok(
    distance(drive.neck, middle(drive)) > distance(drive.neck, middle(poseAt('Rowing Machine', 0.5))),
  );
});

test('direction arbitration, full orbit, zoom limits and pan bounds', () => {
  assert.equal(dragIntent(2, 2, false), 'tap');
  assert.equal(dragIntent(4, -30, false), 'scroll');
  assert.equal(dragIntent(10, 4, false), 'rotate');
  assert.equal(dragIntent(4, -30, true), 'pan');
  const start = initialCamera(45);
  for (const turns of [-2, -1, 1, 2]) near(dragCamera(start, 250 * turns, 0, 250, false).yaw, start.yaw);
  const zoom = padZoom(start, 8);
  assert.equal(zoom.zoom, 3);
  const pan = dragCamera(zoom, 900, -900, 240, true);
  assert.deepEqual([pan.panX, pan.panY], [220, -220]);
  assert.deepEqual(padZoom(pan, 0.5), start);
});

test('phase stepping wraps both ways, playback respects rate and repeat', () => {
  assert.deepEqual(speedOptions, [0.5, 1, 1.5]);
  for (const speed of speedOptions) near(tick(0, 50, 1000, speed, true), speed / 20);
  near(tick(0.98, 50, 1000, 1, true), 0.03);
  near(tick(0.98, 50, 1000, 1, false), 1);
  for (const { phases } of Object.values(movements)) {
    const n = phases.length;
    near(stepPhase(0, n, -1), (n - 1) / n);
    near(stepPhase((n - 1) / n, n, 1), 0);
    for (let i = 0; i < n; i++) assert.equal(phaseIndex(i / n, n), i);
  }
});

test('press, fly and raise trajectories follow the bench and the intended movement plane', () => {
  for (const name of ['Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press']) {
    const low = sample(name, 0.5);
    assert.ok(low.hand[1] < sample(name, 0).hand[1] - 25);
    assert.ok(Math.abs(low.hand[0] - low.elbow[0]) < 10);
  }
  assert.ok(poseAt('Incline Dumbbell Press', 0.5).neck[1] > poseAt('Dumbbell Bench Press', 0.5).neck[1] + 25);
  for (const name of ['Dumbbell Fly', 'Lateral Raise', 'Reverse Fly']) {
    assert.ok(sample(name, 0.5).hand[0] > 90);
  }
  assert.ok(sample('Front Raise', 0.5).hand[2] > 60);
  assert.ok(sample('Shoulder Press', 0.5).hand[1] > 225);
  assert.ok(poseAt('Reverse Fly', 0.5).chest[2] > 0.9);
});

test('curl grips, fixed elbows and opposite extension directions', () => {
  for (const name of [
    'Biceps Curl',
    'Hammer Curl',
    'Barbell Curl',
    'Triceps Pushdown',
    'Overhead Triceps Extension',
  ]) {
    const low = sample(name, 0),
      high = sample(name, 0.5);
    near(distance(low.elbow, high.elbow), 0);
    const sign = name === 'Triceps Pushdown' ? -1 : 1;
    assert.ok(sign * (high.hand[1] - low.hand[1]) > 40);
  }
  const grips = (name) => poseAt(name, 0.5).props.filter((x) => x.kind === 'grip');
  assert.equal(grips('Barbell Curl').length, 1);
  assert.equal(grips('Biceps Curl').length, 2);
  assert.equal(grips('Hammer Curl').length, 2);
  const axis = (bar) => sub(bar.a, bar.b);
  near(dot(axis(grips('Biceps Curl')[0]), axis(grips('Hammer Curl')[0])), 0);
});

test('deadlift variants, rows, crunch and moving leg press platform', () => {
  assert.ok(sample('Deadlift', 0).hand[1] < 28 && sample('Deadlift', 0.5).hand[1] > 95);
  assert.ok(sample('Romanian Deadlift', 0.5).hand[1] > 36);
  assert.ok(sample('Romanian Deadlift', 0.5).hip[1] > sample('Deadlift', 0).hip[1] + 10);
  assert.ok(sample('Bent-over Row', 0.5).hand[1] > sample('Bent-over Row', 0).hand[1] + 30);
  assert.ok(sample('One-arm Dumbbell Row', 0.5).hand[2] < sample('One-arm Dumbbell Row', 0).hand[2] - 30);
  assert.ok(sample('Lat Pulldown', 0.5).hand[1] < sample('Lat Pulldown', 0).hand[1] - 50);
  assert.ok(sample('Seated Cable Row', 0.5).hand[2] < sample('Seated Cable Row', 0).hand[2] - 35);
  assert.ok(poseAt('Crunch', 0.5).neck[1] > poseAt('Crunch', 0).neck[1] + 14);
  const platform = (t) =>
    poseAt('Leg Press', t).props.find((item) => item.kind === 'pad' && item.width === 58);
  near(
    distance(platform(0).a, platform(0.5).a),
    distance(sample('Leg Press', 0).ankle, sample('Leg Press', 0.5).ankle),
  );
});
