// No account data in the event. Mounted readers refetch through the current JWT.
const listeners = new Set();

/** @param {() => void} listener */
export function onMealsChanged(listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function mealsChanged() {
  for (const listener of listeners) listener();
}
