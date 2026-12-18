import { api } from './api.js';

/** @param {string} [search] @param {string} [muscleGroup] */
export async function getExercises(search = '', muscleGroup = '') {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (muscleGroup.trim()) params.muscle_group = muscleGroup.trim();
  const { data } = await api.get('workouts/exercises/', { params });
  return data;
}

export async function getWorkoutSummary() {
  const { data } = await api.get('workouts/summary/', { params: { period: 'week' } });
  return data;
}

export async function getWorkoutSessions(page = 1, status = '') {
  /** @type {Record<string, number | string>} */
  const params = { page };
  if (status) params.status = status;
  const { data } = await api.get('workouts/sessions/', { params });
  return data;
}

/** @param {number} id */
export async function getWorkoutSession(id) {
  const { data } = await api.get(`workouts/sessions/${id}/`);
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
