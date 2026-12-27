// Keep the JPEG in memory only. Never delete the original from the user’s library.
export async function pickMeal(camera, picker, compress, release, web) {
  if (camera && !web && !(await picker.requestCameraPermissionsAsync()).granted) {
    throw new Error('permission');
  }
  const options = { mediaTypes: ['images'], quality: 0.86, exif: false };
  const result = camera
    ? await picker.launchCameraAsync(options)
    : await picker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const asset = result.assets[0];
  try {
    if (
      asset.fileSize > 20_000_000 ||
      !asset.width ||
      !asset.height ||
      asset.width * asset.height > 50_000_000 ||
      (web && !/^image\/(jpeg|png|webp|avif)$/i.test(asset.mimeType))
    )
      throw new Error('format');
    const largest = asset.width >= asset.height ? 'width' : 'height';
    const photo = await compress(asset.uri, { [largest]: Math.min(asset[largest], 1024) });
    try {
      if (!photo.base64 || photo.base64.length > 2_000_000) throw new Error('format');
      return photo.base64;
    } finally {
      release(photo.uri);
    }
  } finally {
    release(asset.uri);
  }
}

export const nutrients = ['calories', 'protein', 'carbs', 'fat'];
export function quantity(raw) {
  const value = String(raw).trim().replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}
export function validItem(item) {
  const grams = quantity(item.grams);
  return (
    grams > 0 &&
    grams <= 5000 &&
    (Boolean(item.food) ||
      (Boolean(item.name.trim()) &&
        Math.round(100 * (quantity(item.protein) + quantity(item.carbs) + quantity(item.fat))) <= 10000 &&
        nutrients.every((key) => quantity(item[key]) <= (key === 'calories' ? 1000 : 100))))
  );
}
export function submission(item) {
  const grams = quantity(item.grams);
  if (item.food) return { food: item.food, grams };
  return { ...item, grams, ...Object.fromEntries(nutrients.map((key) => [key, quantity(item[key])])) };
}
