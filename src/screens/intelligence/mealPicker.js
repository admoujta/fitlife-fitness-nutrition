import { Platform } from 'react-native';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { pickMeal } from './photo';

function release(uri) {
  if (Platform.OS === 'web') {
    if (uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
    return;
  }
  if (!uri?.startsWith(Paths.cache.uri.replace(/\/?$/, '/'))) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The OS may already have evicted a cache entry.
  }
}

async function compress(uri, size) {
  const ctx = ImageManipulator.manipulate(uri);
  let rendered;
  try {
    rendered = await ctx.resize(size).renderAsync();
    return await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.76, base64: true });
  } finally {
    rendered?.release?.();
    ctx.release?.();
  }
}
export const selectMeal = (camera) => pickMeal(camera, Picker, compress, release, Platform.OS === 'web');
