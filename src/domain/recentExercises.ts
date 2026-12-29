import { getExerciseById } from './exerciseCatalog';

export const RECENT_EXERCISES_STORAGE_KEY = 'kettlebell-log.recent-exercises.v1';
export const MAX_RECENT_EXERCISES = 5;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage;
  } catch {
    return null;
  }
}

function sanitizeIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) {
    return [];
  }
  const result: string[] = [];
  for (const id of ids) {
    if (typeof id === 'string' && getExerciseById(id) && !result.includes(id)) {
      result.push(id);
      if (result.length >= MAX_RECENT_EXERCISES) {
        break;
      }
    }
  }
  return result;
}

export function getRecentExerciseIds(storage: StorageLike | null = defaultStorage()): string[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(RECENT_EXERCISES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return sanitizeIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function recordUsedExercises(
  catalogIds: string[],
  storage: StorageLike | null = defaultStorage(),
): string[] {
  const previous = getRecentExerciseIds(storage);
  const combined = sanitizeIds([...catalogIds, ...previous]);
  if (!storage) {
    return combined;
  }
  try {
    storage.setItem(RECENT_EXERCISES_STORAGE_KEY, JSON.stringify(combined));
  } catch {
    // ignore write failures; recent exercises are a convenience feature
  }
  return combined;
}
