// Web keeps preferences in PostgreSQL without importing native notification code.
export const supported = false;
export const switchAccount = async () => {};
export const syncReminders = async () => false;
export const testReminder = async () => false;
export const listenForReminders = () => undefined;
