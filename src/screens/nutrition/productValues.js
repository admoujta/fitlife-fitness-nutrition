export const nutrients = {
  calories: 'Calories',
  protein: 'Protéines',
  carbs: 'Glucides',
  fat: 'Lipides',
  sugars: 'Sucres',
  fiber: 'Fibres',
  salt: 'Sel',
};
const required = ['calories', 'protein', 'carbs', 'fat'];

export function validBarcode(value) {
  return /^(?:\d{8}|\d{12,14})$/.test(value) && /[1-9]/.test(value);
}

export function labelValues(fields) {
  if (!fields.name?.trim()) return null;
  const data = { name: fields.name.trim(), brand: fields.brand?.trim() || '' };
  for (const key of Object.keys(nutrients)) {
    const value = String(fields[key] ?? '')
      .trim()
      .replace(',', '.');
    if (!value && !required.includes(key)) continue;
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) > (key === 'calories' ? 1000 : 100)) return null;
    data[key] = value;
  }
  return data;
}

export function portionAmount(per100, portion) {
  if (per100 == null || !portion) return null;
  return Math.floor((Math.round(Number(per100) * 100) * portion.hundredths + 5000) / 10000) / 100;
}
