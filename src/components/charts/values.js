export function fraction(value, target) {
  return target > 0 && value != null ? Math.max(0, Math.min(1, value / target)) : 0;
}

export function macroShares(totals) {
  const energy = [totals.protein * 4, totals.carbs * 4, totals.fat * 9];
  const total = energy.reduce((sum, n) => sum + n, 0);
  return energy.map((n) => fraction(n, total));
}

export function activity(day) {
  return Number(day.meal_count > 0) + Number(day.workouts > 0) + Number(day.water_ml > 0);
}
