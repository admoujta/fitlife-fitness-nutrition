import assert from 'node:assert/strict';
import test from 'node:test';
import { sleepPayload, localDay, sleepMinutes } from '../src/screens/recovery/sleep.js';
import { pickMeal, validItem, submission } from '../src/screens/intelligence/photo.js';
import { createApiClient } from '../src/services/apiClient.js';

test('sleep uses local wake day including overnight intervals', () => {
  assert.equal(localDay(new Date(2026, 0, 1, 0, 10)), '2026-01-01');
  assert.equal(sleepMinutes('23:45', '07:00'), 435);
  assert.equal(sleepMinutes('04:42', '09:55'), 313);
  for (const time of ['25:00', '21:70', '12:00', '0:00', '']) assert.equal(sleepMinutes(time, '12:00'), null);
});

test('only complete sleep reports are submitted and the client never supplies duration', () => {
  const night = {
    bedtime: '21:00',
    wake_time: '05:00',
    quality: 4,
    awakenings: '2',
    notes: '  Hello ',
    date: '2024-02-29',
  };
  assert.deepEqual(sleepPayload(night, '2024-02-29'), {
    bedtime: '21:00',
    wake_time: '05:00',
    quality: 4,
    awakenings: 2,
    notes: 'Hello',
  });
  for (const changes of [
    { date: '2023-02-29' },
    { date: '2024-03-01' },
    { quality: null },
    { awakenings: '1.2' },
    { awakenings: '' },
  ])
    assert.equal(sleepPayload({ ...night, ...changes }, '2024-02-29'), null);
});

test('denied camera permission and cancelled selection do not access media', async () => {
  const picker = {
    requestCameraPermissionsAsync: async () => ({ granted: false }),
    launchCameraAsync: () => assert.fail(),
    launchImageLibraryAsync: async () => ({ canceled: true }),
  };
  await assert.rejects(pickMeal(true, picker, assert.fail, assert.fail, false), /permission/);
  assert.equal(await pickMeal(false, picker, assert.fail, assert.fail, false), null);
});

test('meal preview bounds dimensions, rejects oversized output and cleans transient assets on failure', async () => {
  const image = { width: 3000, height: 4000, uri: 'input', fileSize: 10_000_000 };
  const picker = { launchImageLibraryAsync: async () => ({ assets: [image] }) };
  const released = [];
  const release = (uri) => released.push(uri);
  const result = await pickMeal(
    false,
    picker,
    async (uri, size) => {
      assert.equal(uri, 'input');
      assert.deepEqual(size, { height: 1024 });
      return { uri: 'copy', base64: 'jpeg' };
    },
    release,
    false,
  );
  assert.equal(result, 'jpeg');
  await assert.rejects(
    pickMeal(false, picker, async () => ({ uri: 'large', base64: 'x'.repeat(2_000_001) }), release, false),
    /format/,
  );
  image.fileSize = 23_000_000;
  await assert.rejects(pickMeal(false, picker, assert.fail, release, false), /format/);
  assert.deepEqual(released, ['copy', 'input', 'large', 'input', 'input']);
});

test('journal confirmation sends corrected numbers or a catalogue ID with grams', () => {
  const item = {
    name: 'Rice',
    grams: '70,25',
    calories: '120',
    fat: '0',
    carbs: '25',
    protein: '5',
    confidence: 'low',
  };
  assert.equal(validItem(item), true);
  for (const changes of [
    { grams: '0' },
    { fat: '-4' },
    { fat: '70.01' },
    { calories: '1500' },
    { grams: '' },
    { name: ' ' },
    { protein: '6.001' },
  ])
    assert.equal(validItem({ ...item, ...changes }), false);
  assert.equal(submission(item).grams, 70.25);
  assert.deepEqual(submission({ ...item, food: 14 }), { food: 14, grams: 70.25 });
});

test('logout attempts remote revocation and clears local storage even offline', async () => {
  const paths = [];
  let stored;
  const client = createApiClient({
    baseURL: 'https://example.test/api/',
    tokenStore: {
      read: async () => stored,
      write: async (t) => {
        stored = t;
      },
      clear: async () => {
        stored = null;
      },
    },
    adapter: async (config) => {
      paths.push(config.url);
      if (config.url === 'auth/logout/') throw new Error('offline');
      return { data: { access: 'a', refresh: 'b' }, config, status: 200, headers: {}, statusText: '' };
    },
  });
  await client.login({ username: 'test', password: 'fixture' });
  await client.clearSession({ revoke: true });
  assert.deepEqual(paths, ['auth/token/', 'auth/logout/']);
  assert.equal(stored, null);
  assert.equal(await client.hasSession(), false);
});
