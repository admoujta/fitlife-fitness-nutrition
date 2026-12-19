import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { defaults } from '../src/reminders/plan.js';

const scheduled = new Map();
const presented = new Set();
const rows = [{ ...defaults('weight'), enabled: true }];
let granted = false;
let channelEnabled = true;
let prompts = 0;
let allow = false;
let suspendPermission;
const platform = { OS: 'android' };

mock.module('react-native', { exports: { Platform: platform } });
mock.module('../src/services/reminderService.js', { exports: { getReminders: async () => rows } });
mock.module('expo-notifications', {
  exports: {
    AndroidImportance: { DEFAULT: 3, NONE: 0 },
    IosAuthorizationStatus: { PROVISIONAL: 3 },
    SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
    setNotificationHandler() {},
    setNotificationChannelAsync: async () => ({ importance: channelEnabled ? 3 : 0 }),
    getPermissionsAsync: async () => ({ granted, canAskAgain: true }),
    async requestPermissionsAsync() {
      prompts++;
      await suspendPermission?.();
      granted = allow;
      return { granted };
    },
    getAllScheduledNotificationsAsync: async () => [...scheduled.values()],
    cancelScheduledNotificationAsync: async (id) => scheduled.delete(id),
    async scheduleNotificationAsync(entry) {
      assert.ok(!scheduled.has(entry.identifier));
      scheduled.set(entry.identifier, entry);
    },
    getPresentedNotificationsAsync: async () =>
      [...presented].map((identifier) => ({ request: { identifier } })),
    dismissNotificationAsync: async (id) => presented.delete(id),
  },
});
const { switchAccount, syncReminders, testReminder } = await import('../src/reminders/device.native.js');

test('foreground never prompts and an explicit refusal leaves no weekly schedule', async () => {
  await switchAccount(7);
  assert.equal(await syncReminders(7), false);
  assert.equal(prompts, 0);
  assert.equal(await syncReminders(7, rows, true), false);
  assert.equal(prompts, 1);
  assert.equal(scheduled.size, 0);
});

test('granted permission schedules once, blocked Android channel cancels, logout cleans only FitLife', async () => {
  await switchAccount(7);
  allow = true;
  assert.equal(await syncReminders(7, rows, true), true);
  assert.equal(await syncReminders(7), true);
  assert.equal(scheduled.size, 1);
  assert.equal([...scheduled.values()][0].trigger.type, 'weekly');
  channelEnabled = false;
  assert.equal(await syncReminders(7), false);
  assert.equal(scheduled.size, 0);
  channelEnabled = true;
  await syncReminders(7);
  assert.equal(await testReminder(7), true);
  assert.equal(scheduled.get('fitlife.v3.7.test').trigger.channelId, 'fitlife-local');
  presented.add('fitlife.v3.7.test');
  presented.add('unrelated');
  scheduled.set('unrelated', { identifier: 'unrelated' });
  await switchAccount(null);
  assert.deepEqual([...scheduled.keys()], ['unrelated']);
  assert.deepEqual([...presented], ['unrelated']);
  assert.equal(await testReminder(7), false);
});

test('a delayed permission response cannot schedule reminders for a previous login', async () => {
  granted = false;
  allow = true;
  await switchAccount(8);
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  suspendPermission = () => {
    started.resolve();
    return resume.promise;
  };
  const saving = syncReminders(8, rows, true);
  await started.promise;
  const changed = switchAccount(9);
  resume.resolve();
  assert.equal(await saving, false);
  await changed;
  assert.ok(![...scheduled.keys()].some((key) => key.startsWith('fitlife.v3.8.')));
});

test('foreground refresh during an iOS permission prompt preserves the explicit action', async () => {
  platform.OS = 'ios';
  granted = false;
  allow = true;
  await switchAccount(10);
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  suspendPermission = () => {
    started.resolve();
    return resume.promise;
  };
  const saving = syncReminders(10, rows, true);
  await started.promise;
  const foreground = syncReminders(10);
  resume.resolve();
  assert.equal(await saving, true);
  assert.equal(await foreground, true);
  assert.equal([...scheduled.keys()].filter((key) => key.startsWith('fitlife.v3.10.')).length, 1);
  assert.equal(await testReminder(10), true);
  assert.equal(scheduled.get('fitlife.v3.10.test').trigger, null);
  await switchAccount(null);
});
