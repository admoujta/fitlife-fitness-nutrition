import { api } from './api.js';
import { ApiError } from './apiErrors.js';

/**
 * @typedef {{ daily_calorie_target: number, weekly_workout_target: number }} GoalPayload
 * @typedef {GoalPayload & { id: number, created_at: string, updated_at: string }} Goal
 */

const goalsPath = 'progress/goals/';

/** @param {AbortSignal} [signal] @returns {Promise<Goal | null>} */
export async function getGoals(signal) {
  const { data } = await api.get(goalsPath, { signal });
  if (data?.goal === null) return null;
  return readSavedGoal(data);
}

/** @param {GoalPayload} payload @returns {Promise<Goal>} */
export async function saveGoals(payload) {
  const { data } = await api.put(goalsPath, payload);
  return readSavedGoal(data);
}

/** @param {{ goal?: Goal } | undefined} data @returns {Goal} */
function readSavedGoal(data) {
  const goal = data?.goal;
  if (
    !goal ||
    !Number.isInteger(goal.id) ||
    !Number.isInteger(goal.daily_calorie_target) ||
    !Number.isInteger(goal.weekly_workout_target) ||
    typeof goal.created_at !== 'string' ||
    typeof goal.updated_at !== 'string'
  ) {
    throw new ApiError('invalid_response', 'The API did not return saved goals.');
  }
  return goal;
}
