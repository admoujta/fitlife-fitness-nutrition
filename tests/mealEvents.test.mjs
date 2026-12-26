import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { onMealsChanged } from '../src/services/mealEvents.js';

const writes = [];
let failure;
const send = async (path, payload) => {
  if (failure) throw failure;
  writes.push({ path, payload });
  return { data: { id: 8 } };
};
mock.module('../src/services/api.js', { exports: { api: { post: send, patch: send, delete: send } } });
const { createMealEntry, updateMealEntry, deleteMealEntry } = await import('../src/services/nutritionService.js');
const { logAnalysis } = await import('../src/services/intelligenceService.js');

test('journal CRUD and Vision notify readers once, with no account data in the event', async () => {
  const events = [];
  const stop = onMealsChanged((...args) => events.push(args));
  const item = { food: 2, grams: 105 };
  await logAnalysis(8, 'lunch', [item], '2026-01-17');
  assert.deepEqual(writes[0].payload, { meal_type: 'lunch', items: [item], confirm: true, date: '2026-01-17' });
  await createMealEntry({ food: 2 });
  await updateMealEntry(8, { quantity_grams: 80 });
  await deleteMealEntry(8);
  assert.deepEqual(events, [[], [], [], []]);
  failure = { status: 400 };
  await assert.rejects(logAnalysis(8, 'lunch', []));
  assert.equal(events.length, 4);
  failure = { status: 409 };
  await assert.rejects(logAnalysis(8, 'lunch', [item]));
  assert.equal(events.length, 5);
  failure = null;
  stop();
  await deleteMealEntry(9);
  assert.equal(events.length, 5);
});
