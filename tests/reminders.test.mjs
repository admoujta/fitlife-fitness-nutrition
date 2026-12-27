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

test('only current-account reminder identifiers can open fixed internal routes', async () => {
  const { destination, prefix } = await import('../src/reminders/plan.js');
  const route = kind => destination(7, prefix + '7.' + kind + '.1.09:00.UTC.ar');
  for (const meal of ['breakfast', 'lunch', 'dinner'])
    assert.deepEqual(route(meal), { pathname: '/nutrition', params: { addRequest: meal } });
  for (const section of ['weight', 'water'])
    assert.deepEqual(route(section), { pathname: '/progression', params: { section } });
  assert.equal(route('workout'), '/fitness');
  assert.equal(route('bedtime'), '/sommeil');
  assert.equal(route('goals'), '/objectifs');
  assert.equal(route('test'), '/notifications');
  assert.equal(route('https://example.org'), null);
  assert.equal(destination(7, prefix + '70.weight.1'), null);
  assert.equal(destination(null, prefix + '7.goals.1'), null);
});

test('a duplicate returned by the OS is replaced with a single weekly entry', async () => {
  const plan = weekPlan(4, [{ ...defaults('weight'), enabled: true }], 'Africa/Casablanca');
  const [entry] = plan.values();
  const calls = [];
  await reconcile({
    list: async () => [entry, entry],
    cancel: async (id) => calls.push(['cancel', id]),
    schedule: async ({ identifier }) => calls.push(['install', identifier]),
  }, plan);
  assert.deepEqual(calls, [['cancel', entry.identifier], ['install', entry.identifier]]);
});
