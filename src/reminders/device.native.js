import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getReminders } from '../services/reminderService';
import { channel, prefix, weekPlan, reconcile } from './plan';

export const supported = true;
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
const driver = {
  list: Notifications.getAllScheduledNotificationsAsync,
  cancel: Notifications.cancelScheduledNotificationAsync,
  schedule: (entry) =>
    Notifications.scheduleNotificationAsync({
      ...entry,
      trigger: { ...entry.trigger, type: Notifications.SchedulableTriggerInputTypes.WEEKLY },
    }),
};
let account = null;
let generation = 0;
let queue = Promise.resolve();

function serial(task) {
  const job = queue.then(task);
  queue = job.catch(() => {});
  return job;
}

async function permitted(ask) {
  if (Platform.OS === 'android') {
    const config = await Notifications.setNotificationChannelAsync(channel, {
      name: 'Rappels FitLife',
      importance: AndroidImportance.DEFAULT,
    });
    if (config?.importance === AndroidImportance.NONE) return false;
  }
  let status = await Notifications.getPermissionsAsync();
  if (!status.granted && ask && status.canAskAgain) status = await Notifications.requestPermissionsAsync();
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export function switchAccount(id) {
  account = id;
  generation++;
  // Always run cleanup, even if a new login arrives while cancellation is pending.
  return serial(async () => {
    const keep = id ? prefix + id + '.' : null;
    for (const { identifier } of await driver.list()) {
      if (identifier.startsWith(prefix) && (!keep || !identifier.startsWith(keep)))
        await driver.cancel(identifier);
    }
    for (const { request } of await Notifications.getPresentedNotificationsAsync()) {
      if (request.identifier.startsWith(prefix) && (!keep || !request.identifier.startsWith(keep)))
        await Notifications.dismissNotificationAsync(request.identifier);
    }
  });
}

export async function syncReminders(id, rows, ask = false) {
  if (!id || account !== id) return false;
  const ticket = ++generation;
  const preferences = rows ?? (await getReminders());
  return serial(async () => {
    if (ticket !== generation) return false;
    const allowed = await permitted(ask);
    if (ticket !== generation) return false;
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    await reconcile(driver, allowed ? weekPlan(id, preferences, zone) : new Map());
    return allowed;
  });
}

export function testReminder(id) {
  return serial(async () => {
    if (account !== id || !(await permitted(true)) || account !== id) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: prefix + id + '.test',
      content: { title: 'FitLife', body: 'Tes rappels sont prêts.', sound: 'default' },
      trigger: Platform.OS === 'android' ? { channelId: channel } : null,
    });
    return true;
  });
}
