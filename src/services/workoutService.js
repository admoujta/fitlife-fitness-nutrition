import { api } from './api.js';

/** @param {string} [search] @param {string} [muscleGroup] @param {AbortSignal} [signal] @param {string} [equipment] */
export async function getExercises(search = '', muscleGroup = '', signal, equipment = '') {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (muscleGroup.trim()) params.muscle_group = muscleGroup.trim();
  if (equipment.trim()) params.equipment = equipment.trim();
  const { data } = await api.get('workouts/exercises/', { params, signal });
  return data;
}

/** @param {number} id @param {AbortSignal} [signal] */
export async function getExerciseHistory(id, signal) {
  const { data } = await api.get(`workouts/exercises/${id}/history/`, { signal });
  return data;
}

/** @param {AbortSignal} [signal] */
export async function getWorkoutSummary(signal) {
  const { data } = await api.get('workouts/summary/', { params: { period: 'week' }, signal });
  return data;
}

/** @param {number} [page] @param {string} [status] @param {AbortSignal} [signal] */
export async function getWorkoutSessions(page = 1, status = '', signal) {
  /** @type {Record<string, number | string>} */
  const params = { page };
  if (status) params.status = status;
  const { data } = await api.get('workouts/sessions/', { params, signal });
  return data;
}

/** @param {number} id @param {AbortSignal} [signal] */
export async function getWorkoutSession(id, signal) {
  const { data } = await api.get(`workouts/sessions/${id}/`, { signal });
  return data;
}

/** @param {number} id */
export async function deleteWorkoutSession(id) {
  await api.delete(`workouts/sessions/${id}/`);
}

/** @param {Record<string, unknown>} payload */
export async function createWorkoutSession(payload) {
  const { data } = await api.post('workouts/sessions/', payload);
  return data;
}

/** @param {number} id */
export async function finishWorkoutSession(id) {
  const { data } = await api.patch(`workouts/sessions/${id}/`, { status: 'completed' });
  return data;
}

/** @param {number} sessionId @param {Record<string, unknown>} payload */
export async function addWorkoutSet(sessionId, payload) {
  const { data } = await api.post(`workouts/sessions/${sessionId}/sets/`, payload);
  return data;
}

/** @param {number} id @param {Record<string, unknown>} payload */
export async function updateWorkoutSet(id, payload) {
  const { data } = await api.patch(`workouts/sets/${id}/`, payload);
  return data;
}

/** @param {number} id */
export async function deleteWorkoutSet(id) {
  await api.delete(`workouts/sets/${id}/`);
}

/** @param {number} id @param {AbortSignal} [signal] */
export async function getExercise(id, signal) {
  const { data } = await api.get(`workouts/exercises/${id}/`, { signal });
  return data;
}

/** @param {number} id @param {boolean} favorite */
export async function setExerciseFavorite(id, favorite) {
  const endpoint = `workouts/exercises/${id}/favorite/`;
  if (favorite) await api.put(endpoint, {});
  else await api.delete(endpoint);
}
