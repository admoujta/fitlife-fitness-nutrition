import { api } from './api';

export async function searchFoods(search = '') {
  const { data } = await api.get('nutrition/foods/', {
    params: search.trim() ? { search: search.trim() } : {},
  });
  return Array.isArray(data) ? data : (data.results || []);
}

export async function getFood(id) {
  const { data } = await api.get(`nutrition/foods/${id}/`);
  return data;
}

export async function getMealEntries(date) {
  const { data } = await api.get('nutrition/entries/', { params: date ? { date } : {} });
  return Array.isArray(data) ? data : (data.results || []);
}

export async function createMealEntry(payload) {
  const { data } = await api.post('nutrition/entries/', payload);
  return data;
}

export async function updateMealEntry(id, payload) {
  const { data } = await api.patch(`nutrition/entries/${id}/`, payload);
  return data;
}

export async function deleteMealEntry(id) {
  await api.delete(`nutrition/entries/${id}/`);
}

export async function getDailySummary(date) {
  const { data } = await api.get('nutrition/summary/', { params: date ? { date } : {} });
  return data;
}
