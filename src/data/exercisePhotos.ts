import { EXERCISE_PHOTO_META } from './exercisePhotoMeta';

const PHOTO_URLS = import.meta.glob('../assets/exercise-photos/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export interface ExercisePhoto {
  frames: string[];
  source: string;
  approx: boolean;
}

export function getExercisePhoto(exerciseId: string): ExercisePhoto | undefined {
  const meta = EXERCISE_PHOTO_META[exerciseId];
  if (!meta) return undefined;
  const frames: string[] = [];
  for (let i = 0; i < meta.frames; i += 1) {
    const url = PHOTO_URLS[`../assets/exercise-photos/${exerciseId}-${i}.jpg`];
    if (url) frames.push(url);
  }
  if (frames.length === 0) return undefined;
  return { frames, source: meta.source, approx: meta.approx };
}
