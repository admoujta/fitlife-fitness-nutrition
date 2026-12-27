import { mealsChanged } from './mealEvents.js';
import { api } from './api.js';
import { ApiError } from './apiErrors.js';

/**
 * @typedef {number} NutritionId
 * @typedef {'breakfast' | 'lunch' | 'dinner' | 'snack'} MealType
 * @typedef {string} JournalDate Date in YYYY-MM-DD format.
 * @typedef {string} DecimalText Decimal with two places in JSON.
 * @typedef {{ id: NutritionId, name: string, display_name_fr?: string, source_reference?: string, calories_per_100g: DecimalText,
 *   protein_per_100g: DecimalText, carbs_per_100g: DecimalText, fat_per_100g: DecimalText }} Food
 * @typedef {{ food: NutritionId, meal_type: MealType, quantity_grams: DecimalText | number,
 *   consumed_at?: string }} MealPayload
 * @typedef {{ calories: number, protein: number, carbs: number, fat: number }} Macros
 * @typedef {Macros & { id: NutritionId, food: NutritionId, food_name: string, food_name_fr?: string, source_reference?: string,
 *   meal_type: MealType, quantity_grams: DecimalText, consumed_at: string }} MealEntry
 * @typedef {{ date: JournalDate, entries_count: number, totals: Macros }} DailySummary
 */

/**
 * @template T
 * @param {T[] | { results?: T[] } | null | undefined} data
 * @returns {T[]}
 */
function readList(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

/** @param {string} [search] @param {AbortSignal} [signal] @returns {Promise<Food[]>} */
export async function searchFoods(search = '', signal) {
  const query = search.trim();
  const { data } = await api.get('nutrition/foods/', {
    params: query ? { search: query } : {},
    signal,
  });
  return readList(data);
}

/** @param {AbortSignal} [signal] @returns {Promise<Food[]>} */
export async function getRecentFoods(signal) {
  const { data } = await api.get('nutrition/foods/recent/', { signal });
  return readList(data);
}

/** @param {AbortSignal} [signal] @returns {Promise<Food[]>} */
export async function getFavoriteFoods(signal) {
  const { data } = await api.get('nutrition/foods/favorites/', { signal });
  return readList(data);
}

/** @param {number} id @param {boolean} favorite */
export async function setFoodFavorite(id, favorite) {
  if (favorite) await api.put(`nutrition/foods/${id}/favorite/`, {});
  else await api.delete(`nutrition/foods/${id}/favorite/`);
}

/** @param {NutritionId} id @param {AbortSignal} [signal] @returns {Promise<Food>} */
export async function getFood(id, signal) {
  const { data } = await api.get(`nutrition/foods/${id}/`, { signal });
  return data;
}

/** @param {JournalDate} [date] @param {AbortSignal} [signal] @returns {Promise<MealEntry[]>} */
export async function getMealEntries(date, signal) {
  const { data } = await api.get('nutrition/entries/', { params: date ? { date } : {}, signal });
  return readList(data);
}

/** @param {MealPayload} payload @returns {Promise<MealEntry>} */
export async function createMealEntry(payload) {
  const { data } = await api.post('nutrition/entries/', payload);
  mealsChanged();
  return data;
}

/** @param {NutritionId} id @param {Partial<MealPayload>} payload @returns {Promise<MealEntry>} */
export async function updateMealEntry(id, payload) {
  const { data } = await api.patch(`nutrition/entries/${id}/`, payload);
  mealsChanged();
  return data;
}

/** @param {NutritionId} id */
export async function deleteMealEntry(id) {
  await api.delete(`nutrition/entries/${id}/`);
  mealsChanged();
}

/** @param {JournalDate} [date] @param {AbortSignal} [signal] @returns {Promise<DailySummary>} */
export async function getDailySummary(date, signal) {
  const { data } = await api.get('nutrition/summary/', { params: date ? { date } : {}, signal });
  if (!data?.totals) {
    throw new ApiError('invalid_response', 'The API did not return daily nutrition totals.');
  }
  return data;
}
