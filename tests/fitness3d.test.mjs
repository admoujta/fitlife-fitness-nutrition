import assert from 'node:assert/strict';
import test from 'node:test';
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

test('movements articulate the arms without displacing the torso', () => {
  for (const motion of poses) {
    const rest = projectMesh({ motion, phase: 0 });
    const active = projectMesh({ motion, phase: .5 });
    assert.deepEqual(rest.slice(0, 100), active.slice(0, 100));
    assert.notDeepEqual(rest, active);
    assert.deepEqual(rest, projectMesh({ motion, phase: 1 }));
  }
  assert.deepEqual(projectMesh({ motion: 'unknown', phase: .5 }), projectMesh());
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
    { name: 'Biceps Curl', display_name_fr: 'Curl biceps', muscle_group: 'Biceps', equipment: 'Dumbbells', is_favorite: true },
  ];
  const t = key => fitness[key][1];
  assert.deepEqual(filterCatalogue(records, { search: 'القرفصاء' }, t), [records[0]]);
  assert.deepEqual(filterCatalogue(records, { search: 'curl', favorites: true, muscle: 'Arms', equipment: 'Dumbbells' }, t), [records[1]]);
  assert.deepEqual(filterCatalogue(records, { search: 'squat', favorites: true }, t), []);
});

test('projection benchmark, 360 frames with arm animation and changing yaw', t => {
  const samples = [];
  let batches = 0;
  for (let i = -30; i < 360; i++) {
    const camera = { yaw: i * Math.PI / 180, motion: 'curl', phase: i / 72 };
    const start = performance.now();
    const { paths, visible } = renderMesh(camera, 'Biceps');
    const elapsed = performance.now() - start;
    if (i >= 0) samples.push(elapsed);
    assert.ok(visible.length > 300);
    assert.ok(paths.length < 220);
    assert.ok(paths.every(batch => !/NaN|Infinity/.test(batch.path)));
    batches += i < 0 ? 0 : paths.length;
  }
  samples.sort((a, b) => a - b);
  t.diagnostic(`p50 ${samples[180].toFixed(3)} ms, p95 ${samples[342].toFixed(3)} ms, mean batches ${(batches / 360).toFixed(1)}`);
});

test('level filter combines with equipment and excludes missing guides', () => {
  const item = { name: 'Squat', equipment: 'Bodyweight', guide: { difficulty: 'beginner' } };
  const records = [item, { ...item, guide: null }, { ...item, equipment: 'Barbell' }];
  const filters = {search: '', equipment: 'Bodyweight', difficulty: 'beginner'};
  assert.deepEqual(filterCatalogue(records, filters, s => s), [item]);
});
