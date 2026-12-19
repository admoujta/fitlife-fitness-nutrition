import assert from 'node:assert/strict';
import test from 'node:test';
import { clockLabel, elapsedSeconds, workoutMetrics } from '../src/screens/workouts/workoutValues.js';
import { shiftDay, durationLabel } from '../src/constants/format.js';

test('elapsed workout duration uses timestamps across background gaps', () => {
  assert.equal(elapsedSeconds('2026-12-19T00:00:00Z', Date.parse('2026-12-19T01:05:10Z')), 3910);
  assert.equal(clockLabel(3910), '01:05:10');
});

test('workout volume only sums sets with a weight and repetitions', () => {
  const result = workoutMetrics([
    { exercise: 1, reps: 8, weight_kg: '12.50' },
    { exercise: 1, reps: 0, weight_kg: '10' },
    { exercise: 2, duration_seconds: 30, reps: null, weight_kg: null },
  ]);
  assert.deepEqual(result, { exerciseCount: 2, setCount: 3, reps: 8, volume: 100 });
  assert.equal(workoutMetrics([{ exercise: 1, reps: 10, weight_kg: null }]).volume, null);
});

test('UTC date navigation crosses month and year boundaries', () => {
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29');
  assert.equal(durationLabel(90), '1 h 30 min');
});

import { fraction, activity, macroShares } from '../src/components/charts/values.js';

test('rings handle disabled goals, missing measures and overruns', () => {
  assert.equal(fraction(1, 0), 0);
  assert.equal(fraction(null, 2), 0);
  assert.equal(fraction(4, 3), 1);
  assert.equal(fraction(150, 300), 0.5);
});

test('macro percentages use 4/4/9 and handle days without meals', () => {
  assert.deepEqual(macroShares({ protein: 9, carbs: 9, fat: 8 }), [0.25, 0.25, 0.5]);
  assert.deepEqual(macroShares({ protein: 0, carbs: 0, fat: 0 }), [0, 0, 0]);
  assert.equal(activity({ meal_count: 3, water_ml: 300, workouts: 2 }), 3);
});
