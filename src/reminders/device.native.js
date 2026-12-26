import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getReminders } from '../services/reminderService.js';
import { translate } from '../i18n/format.js';
import messages from '../i18n/messages.js';
import { channel, prefix, weekPlan, reconcile, destination } from './plan.js';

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
let language = 'fr';
let generation = 0;
let refreshNumber = 0;
let queue = Promise.resolve();

function serial(task) {
  const job = queue.then(task);
  queue = job.catch(() => {});
  return job;
}

async function permitted(ask) {
  if (Platform.OS === 'android') {
    const config = await Notifications.setNotificationChannelAsync(channel, {
      name: translate(messages, language, 'Rappels FitLife'),
      importance: AndroidImportance.DEFAULT,
    });
    if (config?.importance === AndroidImportance.NONE) return false;
  }
  let status = await Notifications.getPermissionsAsync();
  if (!status.granted && ask && status.canAskAgain) status = await Notifications.requestPermissionsAsync();
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export function switchAccount(id, lang = 'fr') {
  language = lang;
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
  // A permission dialog can itself cause a foreground refresh. Only a newer
  // save or a session change can supersede the explicit action that opened it.
  const ticket = rows ? ++generation : generation;
  const refresh = ++refreshNumber;
  const superseded = () => ticket !== generation || (!rows && refresh !== refreshNumber);
  const preferences = rows ?? (await getReminders());
  return serial(async () => {
    if (superseded()) return false;
    const allowed = await permitted(ask);
    if (superseded()) return false;
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    await reconcile(driver, allowed ? weekPlan(id, preferences, zone, language) : new Map());
    return allowed;
  });
}

export function testReminder(id) {
  return serial(async () => {
    if (account !== id || !(await permitted(true)) || account !== id) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: prefix + id + '.test',
      content: {
        title: 'FitLife',
        body: translate(messages, language, 'Tes rappels sont prêts.'),
        sound: 'default',
      },
      trigger: Platform.OS === 'android' ? { channelId: channel } : null,
    });
    return true;
  });
}

export function listenForReminders(id, navigate) {
  let last;
  function handle(response) {
    const notification = response?.notification;
    if (!notification || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const identifier = notification.request.identifier;
    if (!identifier?.startsWith(prefix)) return;
    const key = identifier + ':' + notification.date;
    if (key === last) return;
    last = key;
    // Consume stale FitLife taps too. They must not replay on a later login.
    Notifications.clearLastNotificationResponse();
    const target = destination(id, identifier);
    if (target) navigate(target);
  }
  const listener = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => listener.remove();
}
