import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults, types, weekPlan, reconcile } from '../src/reminders/plan.js';

test('eight disabled defaults and ISO weekdays map to Expo local weekly triggers', () => {
  const rows = Object.keys(types).map(defaults);
  assert.equal(rows.length, 8);
  assert.equal(weekPlan(1, rows, 'UTC').size, 0);
  const plan = weekPlan(1, [{ ...rows[0], enabled: true, weekdays: [1, 7], local_time: '08:05' }], 'UTC');
  assert.deepEqual(
    [...plan.values()].map((x) => [x.trigger.weekday, x.trigger.hour, x.trigger.minute]),
    [
      [2, 8, 5],
      [1, 8, 5],
    ],
  );
});

test('rescheduling replaces changed hours, time zones and accounts without duplicates', async () => {
  const keys = new Set(['unrelated']);
  const driver = {
    list: async () => [...keys].map((identifier) => ({ identifier })),
    cancel: async (id) => keys.delete(id),
    schedule: async ({ identifier }) => {
      assert.ok(!keys.has(identifier));
      keys.add(identifier);
    },
  };
  const pref = { ...defaults('water'), enabled: true };
  for (const [user, zone, local_time] of [
    [1, 'UTC', '10:00'],
    [1, 'UTC', '11:00'],
    [1, 'Europe/Paris', '11:00'],
    [2, 'UTC', '11:00'],
  ]) {
    const plan = weekPlan(user, [{ ...pref, local_time }], zone);
    await reconcile(driver, plan);
    await reconcile(driver, plan);
    assert.deepEqual([...keys], ['unrelated', ...plan.keys()]);
  }
  await reconcile(driver, new Map());
  assert.deepEqual([...keys], ['unrelated']);
});
