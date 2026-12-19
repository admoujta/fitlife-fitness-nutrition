import { api } from './api.js';

/** @param {number} [days] @param {AbortSignal} [signal] */
export async function getAnalytics(days = 7, signal) {
  const { data } = await api.get('progress/analytics/', { params: { days }, signal });
  return data;
}

/** @param {AbortSignal} [signal] */
export async function getTrackingTargets(signal) {
  const { data } = await api.get('progress/targets/', { signal });
  return data;
}

/** @param {{ daily_water_target_ml?: number | null, target_weight_kg?: string | null }} targets */
export async function saveTrackingTargets(targets) {
  const { data } = await api.patch('progress/targets/', targets);
  return data;
}

/** @param {string} date @param {AbortSignal} [signal] */
export async function getWaterEntries(date, signal) {
  const { data } = await api.get('progress/water/', { params: { date }, signal });
  return data;
}

/** @param {{date: string, amount_ml: number}} payload @param {number} [id] */
export async function saveWaterEntry(payload, id) {
  const { data } =
    id == null
      ? await api.post('progress/water/', payload)
      : await api.patch(`progress/water/${id}/`, payload);
  return data;
}

/** @param {number} id */
export async function deleteWaterEntry(id) {
  await api.delete(`progress/water/${id}/`);
}

/** @param {AbortSignal} [signal] */
export async function getWeightEntries(signal) {
  const { data } = await api.get('progress/weight/', { params: { days: 90 }, signal });
  return data;
}

/** @param {{date: string, weight_kg: string}} payload @param {number} [id] */
export async function saveWeightEntry(payload, id) {
  const { data } =
    id == null
      ? await api.post('progress/weight/', payload)
      : await api.patch(`progress/weight/${id}/`, payload);
  return data;
}

/** @param {number} id */
export async function deleteWeightEntry(id) {
  await api.delete(`progress/weight/${id}/`);
}
