export function isJournalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function mealTimestampForDay(day, timestamp = new Date().toISOString()) {
  const utcTime = new Date(timestamp).toISOString().slice(11);
  return `${day}T${utcTime}`;
}

function fixedHundredths(value) {
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`;
}

export function parsePortion(value) {
  const parts = /^(\d*)(?:[.,](\d{0,2}))?$/.exec(value.trim());
  if (!parts || (!parts[1] && !parts[2])) return null;

  const hundredths = Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'));
  if (hundredths < 1 || hundredths > 10_000_000) return null;
  return { hundredths, decimal: fixedHundredths(hundredths) };
}

export function previewMacros(food, portion) {
  function scale(value) {
    const [whole, fraction = ''] = String(value).split('.');
    const hundredths = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    // The API's maximum food and portion values keep this product within safe integers.
    return fixedHundredths(Math.floor((hundredths * portion.hundredths + 5000) / 10_000));
  }

  return {
    kcal: scale(food.calories_per_100g),
    protein: scale(food.protein_per_100g),
    carbs: scale(food.carbs_per_100g),
    fat: scale(food.fat_per_100g),
  };
}

export function nutritionErrorMessage(error, fallback) {
  if (error?.status === 401 || error?.code === 'session_expired') {
    return 'Sign in to access your nutrition journal.';
  }

  // The shared client exposes DRF field validation under data.
  for (const value of Object.values(error?.data ?? {})) {
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  }
  return error?.message || fallback;
}
