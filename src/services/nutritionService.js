import { api } from './api.js';

/**
 * @typedef {number} NutritionId A food or meal primary key.
 * @typedef {string} JournalDate A calendar date in YYYY-MM-DD format.
 * @typedef {'breakfast' | 'lunch' | 'dinner' | 'snack'} MealType
 * @typedef {{ id: NutritionId, name: string, calories_per_100g: string,
 *   protein_per_100g: string, carbs_per_100g: string, fat_per_100g: string }} Food
 * @typedef {{ food: NutritionId, meal_type: MealType, quantity_grams: string | number,
 *   consumed_at?: string }} MealPayload
 * @typedef {{ calories: number, protein: number, carbs: number, fat: number }} Macros
 * @typedef {Macros & { id: NutritionId, food: NutritionId, food_name: string,
 *   meal_type: MealType, quantity_grams: string, consumed_at: string }} MealEntry
 * @typedef {{ date: JournalDate, entries_count: number, totals: Macros }} DailySummary
 */

/** @param {string} [search] @returns {Promise<Food[]>} */
export async function searchFoods(search = '') {
  const { data } = await api.get('nutrition/foods/', {
    params: search.trim() ? { search: search.trim() } : {},
  });
  return Array.isArray(data) ? data : (data.results || []);
}

/** @param {NutritionId} id @returns {Promise<Food>} */
export async function getFood(id) {
  const { data } = await api.get(`nutrition/foods/${id}/`);
  return data;
}

/**
 * @param {JournalDate} [date]
 * @param {AbortSignal} [signal]
 * @returns {Promise<MealEntry[]>}
 */
export async function getMealEntries(date, signal) {
  const { data } = await api.get('nutrition/entries/', { params: date ? { date } : {}, signal });
  return Array.isArray(data) ? data : (data.results || []);
}

/** @param {MealPayload} payload @returns {Promise<MealEntry>} */
export async function createMealEntry(payload) {
  const { data } = await api.post('nutrition/entries/', payload);
  return data;
}

/**
 * @param {NutritionId} id
 * @param {Partial<MealPayload>} payload
 * @returns {Promise<MealEntry>}
 */
export async function updateMealEntry(id, payload) {
  const { data } = await api.patch(`nutrition/entries/${id}/`, payload);
  return data;
}

/** @param {NutritionId} id */
export async function deleteMealEntry(id) {
  await api.delete(`nutrition/entries/${id}/`);
}

/**
 * @param {JournalDate} [date]
 * @param {AbortSignal} [signal]
 * @returns {Promise<DailySummary>}
 */
export async function getDailySummary(date, signal) {
  const { data } = await api.get('nutrition/summary/', { params: date ? { date } : {}, signal });
  return data;
}
