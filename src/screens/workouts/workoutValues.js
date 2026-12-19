export const groups = {
  'Full Body': 'Corps entier',
  Arms: 'Bras',
  Chest: 'Pectoraux',
  Back: 'Dos',
  Shoulders: 'Épaules',
  Biceps: 'Biceps',
  Triceps: 'Triceps',
  Legs: 'Jambes',
  Core: 'Abdominaux',
  Cardio: 'Cardio',
};
export const equipmentLabels = {
  Bodyweight: 'Poids du corps',
  Barbell: 'Barre',
  Dumbbells: 'Haltères',
  Cable: 'Poulie',
  Machine: 'Machine',
  None: 'Sans équipement',
  'Pull-up bar': 'Barre de traction',
  'Jump rope': 'Corde à sauter',
};
export const exerciseName = (exercise) => exercise.display_name_fr || exercise.name;
export const setName = (set) => set.exercise_name_fr || set.exercise_name;

export function elapsedSeconds(startedAt, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000));
}

export function clockLabel(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  return [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

export function workoutMetrics(sets) {
  const loggedWeight = sets.filter((set) => set.weight_kg != null && set.reps != null);
  return {
    exerciseCount: new Set(sets.map((set) => set.exercise)).size,
    setCount: sets.length,
    reps: sets.reduce((total, set) => total + (set.reps ?? 0), 0),
    volume: loggedWeight.length
      ? loggedWeight.reduce((total, set) => total + Number(set.weight_kg) * set.reps, 0)
      : null,
  };
}
