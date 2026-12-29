import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  EXERCISES,
  getExerciseById,
  normalizeForSearch,
  searchExercises,
} from './exerciseCatalog';
import { resolveExerciseName } from './shareModel';
import { computeDayTotals, computeTrainingTotals, round2 } from './totals';

describe('exercise catalog', () => {
  it('contains at least 20 exercises in known categories', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(20);
    expect(CATEGORIES).toHaveLength(6);
    const categoryIds = new Set(CATEGORIES.map((category) => category.id));
    for (const exercise of EXERCISES) {
      expect(exercise.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(categoryIds.has(exercise.categoryId)).toBe(true);
    }
    for (const category of CATEGORIES) {
      expect(EXERCISES.some((exercise) => exercise.categoryId === category.id)).toBe(true);
    }
  });

  it('has unique IDs and unique, non-empty names per language', () => {
    const ids = EXERCISES.map((exercise) => exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const lang of ['en', 'de'] as const) {
      const names = EXERCISES.map((exercise) => exercise.name[lang]);
      expect(names.every((name) => name.trim().length > 0)).toBe(true);
      expect(new Set(names).size).toBe(names.length);
    }
    for (const category of CATEGORIES) {
      expect(category.name.en.trim().length).toBeGreaterThan(0);
      expect(category.name.de.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(CATEGORIES.map((c) => c.name.en)).size).toBe(CATEGORIES.length);
    expect(new Set(CATEGORIES.map((c) => c.name.de)).size).toBe(CATEGORIES.length);
  });

  it('normalizes case, umlauts and ß for search', () => {
    expect(normalizeForSearch('Schulterdrücken')).toBe('schulterdrucken');
    expect(normalizeForSearch('GRÖSSE')).toBe('grosse');
    expect(normalizeForSearch('Straße')).toBe('strasse');
  });

  it('searches by active language name, case-insensitively', () => {
    expect(searchExercises('press', null, 'en').map((e) => e.name.en)).toEqual([
      'Overhead Press',
      'Push Press',
      'Floor Press',
    ]);
    expect(searchExercises('PRESS', null, 'en')).toHaveLength(3);
    expect(searchExercises('swing', null, 'en').map((e) => e.name.en)).toEqual([
      'Kettlebell Swing',
      'Single-Arm Swing',
      'American Swing',
    ]);
    expect(searchExercises('swing', null, 'de').map((e) => e.name.de)).toEqual([
      'Kettlebell Swing',
      'Einarmiger Swing',
      'Amerikanischer Swing',
    ]);
    expect(searchExercises('rucken', null, 'de').map((e) => e.name.de)).toContain(
      'Schulterdrücken',
    );
    expect(searchExercises('rucken', null, 'en')).toHaveLength(0);
    expect(searchExercises('schulterdrucken', null, 'en')).toHaveLength(0);
    expect(searchExercises('', null, 'en')).toHaveLength(EXERCISES.length);
  });

  it('combines category filter and search and reports empty results', () => {
    expect(
      searchExercises('press', 'druecken-stossen', 'en').map((e) => e.name.en),
    ).toEqual(['Overhead Press', 'Push Press', 'Floor Press']);
    expect(searchExercises('press', 'schwung-reissen', 'en')).toEqual([]);
    expect(searchExercises('xyz', null, 'en')).toEqual([]);
    expect(searchExercises('', 'rotation-core', 'en').every((e) => e.categoryId === 'rotation-core')).toBe(true);
  });
});

describe('totals', () => {
  it('computes sets, reps and volume for a training', () => {
    const totals = computeTrainingTotals({
      exercises: [
        {
          sets: [
            { reps: 15, weightKg: 24 },
            { reps: 12, weightKg: 24 },
          ],
        },
      ],
    });
    expect(totals).toEqual({ sets: 2, reps: 27, volumeKg: 648 });
  });

  it('rounds commercially to two decimals and avoids float artifacts', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.675)).toBe(2.68);
    expect(
      computeTrainingTotals({
        exercises: [{ sets: [{ reps: 3, weightKg: 12.5 }] }],
      }),
    ).toEqual({ sets: 1, reps: 3, volumeKg: 37.5 });
    expect(
      computeTrainingTotals({
        exercises: [{ sets: [{ reps: 1, weightKg: 0.1 }, { reps: 1, weightKg: 0.1 }, { reps: 1, weightKg: 0.1 }] }],
      }).volumeKg,
    ).toBe(0.3);
  });

  it('computes day totals across multiple trainings', () => {
    const training = {
      exercises: [
        {
          sets: [
            { reps: 15, weightKg: 24 },
            { reps: 12, weightKg: 24 },
          ],
        },
      ],
    };
    expect(computeDayTotals([training, training])).toEqual({
      trainings: 2,
      sets: 4,
      reps: 54,
      volumeKg: 1296,
    });
    expect(computeDayTotals([])).toEqual({ trainings: 0, sets: 0, reps: 0, volumeKg: 0 });
  });
});

describe('resolveExerciseName', () => {
  it('prefers the current catalog name over the stored snapshot', () => {
    const exercise = {
      catalogId: 'overhead-press',
      names: { en: 'Old Name', de: 'Alter Name' },
    };
    expect(getExerciseById('overhead-press')?.name.en).toBe('Overhead Press');
    expect(resolveExerciseName(exercise, 'en')).toBe('Overhead Press');
    expect(resolveExerciseName(exercise, 'de')).toBe('Schulterdrücken');
  });

  it('falls back to the stored snapshot when the catalog entry is missing', () => {
    const exercise = {
      catalogId: 'removed-exercise',
      names: { en: 'Legacy Press', de: 'Alt-Drücken' },
    };
    expect(resolveExerciseName(exercise, 'en')).toBe('Legacy Press');
    expect(resolveExerciseName(exercise, 'de')).toBe('Alt-Drücken');
  });

  it('uses the current catalog name even if the snapshot differs', () => {
    const lookup = () => ({ name: { en: 'Renamed Lift', de: 'Umbenannte Übung' } });
    const exercise = { catalogId: 'whatever', names: { en: 'Snapshot', de: 'Schnappschuss' } };
    expect(resolveExerciseName(exercise, 'en', lookup)).toBe('Renamed Lift');
    expect(resolveExerciseName(exercise, 'de', lookup)).toBe('Umbenannte Übung');
  });
});
