const CALORIE_MIN = 500;
const CALORIE_MAX = 10000;
const WORKOUT_MIN = 0;
const WORKOUT_MAX = 21;

export function parseGoalFields(calories, workouts) {
  const values = [calories.trim(), workouts.trim()];
  if (!values.every(value => /^\d+$/.test(value))) return null;

  const [calorieGoal, workoutGoal] = values.map(Number);
  if (
    calorieGoal < CALORIE_MIN || calorieGoal > CALORIE_MAX ||
    workoutGoal < WORKOUT_MIN || workoutGoal > WORKOUT_MAX
  ) {
    return null;
  }
  return {
    daily_calorie_target: calorieGoal,
    weekly_workout_target: workoutGoal,
  };
}

export const goalRangeMessage =
  `Saisis de ${CALORIE_MIN} à ${CALORIE_MAX} kcal et de ${WORKOUT_MIN} à ${WORKOUT_MAX} séances.`;

export function utcWeek(today = new Date()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(
      today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 6 + index,
    ));
    return date.toISOString().slice(0, 10);
  });
}

export function caloriesFromSummary(summary) {
  return summary.entries_count > 0 ? summary.totals.calories : null;
}

export function isDashboardSessionError(error) {
  return ['session_expired', 'session_changed'].includes(error?.code) || error?.status === 401;
}

export function dashboardErrorMessage(error, fallback) {
  if (error?.code === 'session_expired') return 'Ta session a expiré. Reconnecte-toi.';
  if (isDashboardSessionError(error)) return 'Connecte-toi pour accéder à tes données.';
  if (error?.code === 'network_error') return 'Impossible de joindre FitLife. Vérifie ta connexion et réessaie.';
  if (error?.code === 'timeout') return 'FitLife met trop de temps à répondre. Réessaie.';
  return fallback;
}
