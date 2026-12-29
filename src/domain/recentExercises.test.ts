import { describe, expect, it, vi } from 'vitest';
import {
  getRecentExerciseIds,
  MAX_RECENT_EXERCISES,
  RECENT_EXERCISES_STORAGE_KEY,
  recordUsedExercises,
  type StorageLike,
} from './recentExercises';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe('recent exercises', () => {
  it('returns an empty list for missing or invalid data', () => {
    const storage = new MemoryStorage();
    expect(getRecentExerciseIds(storage)).toEqual([]);
    storage.setItem(RECENT_EXERCISES_STORAGE_KEY, 'not json');
    expect(getRecentExerciseIds(storage)).toEqual([]);
    storage.setItem(RECENT_EXERCISES_STORAGE_KEY, JSON.stringify({ a: 1 }));
    expect(getRecentExerciseIds(storage)).toEqual([]);
    expect(getRecentExerciseIds(null)).toEqual([]);
  });

  it('keeps known IDs only, deduplicated, at most five, in order', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      RECENT_EXERCISES_STORAGE_KEY,
      JSON.stringify([
        'overhead-press',
        'unknown-id',
        'overhead-press',
        'goblet-squat',
        'deadlift',
        'lunge',
        'halo',
        'windmill',
        'kettlebell-swing',
      ]),
    );
    expect(getRecentExerciseIds(storage)).toEqual([
      'overhead-press',
      'goblet-squat',
      'deadlift',
      'lunge',
      'halo',
    ]);
    expect(MAX_RECENT_EXERCISES).toBe(5);
  });

  it('records newly used exercises first and deduplicates existing entries', () => {
    const storage = new MemoryStorage();
    expect(recordUsedExercises(['overhead-press'], storage)).toEqual(['overhead-press']);
    expect(
      recordUsedExercises(['kettlebell-swing', 'overhead-press'], storage),
    ).toEqual(['kettlebell-swing', 'overhead-press']);
    expect(recordUsedExercises(['goblet-squat'], storage)).toEqual([
      'goblet-squat',
      'kettlebell-swing',
      'overhead-press',
    ]);
    expect(getRecentExerciseIds(storage)).toEqual([
      'goblet-squat',
      'kettlebell-swing',
      'overhead-press',
    ]);
  });

  it('limits the list to five unique known exercises', () => {
    const storage = new MemoryStorage();
    const ids = [
      'kettlebell-swing',
      'goblet-squat',
      'deadlift',
      'lunge',
      'halo',
      'windmill',
      'unknown',
    ];
    const result = recordUsedExercises(ids, storage);
    expect(result).toEqual([
      'kettlebell-swing',
      'goblet-squat',
      'deadlift',
      'lunge',
      'halo',
    ]);
  });

  it('is tolerant of storage failures and missing storage', () => {
    const throwingRead: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      setItem: vi.fn(),
    };
    expect(getRecentExerciseIds(throwingRead)).toEqual([]);

    const throwingWrite: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => recordUsedExercises(['overhead-press'], throwingWrite)).not.toThrow();
    expect(recordUsedExercises(['overhead-press'], throwingWrite)).toEqual(['overhead-press']);
    expect(recordUsedExercises(['overhead-press'], null)).toEqual(['overhead-press']);
  });
});
