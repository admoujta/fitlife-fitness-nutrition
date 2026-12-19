import { api } from './api.js';

/** @typedef {{kind:string,enabled:boolean,local_time:string,weekdays:number[]}} Reminder */
const path = 'profile/reminders/';

/** @param {AbortSignal} [signal] @returns {Promise<Reminder[]>} */
export async function getReminders(signal) {
  return (await api.get(path, { signal })).data;
}

/** @param {Reminder} reminder @returns {Promise<Reminder[]>} */
export async function saveReminder(reminder) {
  return (await api.put(path, reminder)).data;
}
