import { describe, expect, it } from 'vitest';
import type { Training } from './types';
import {
  parseWeightInput,
  validateTrainingInput,
  validateTrainingRecord,
  type TrainingInput,
} from './validation';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function validInput(): TrainingInput {
  return {
    date: '2026-12-29',
    durationMinutes: '45',
    note: '  Session note  ',
    exercises: [
      {
        id: 'ex-1',
        catalogId: 'overhead-press',
        names: { en: 'Overhead Press', de: 'Schulterdrücken' },
        sets: [{ id: 'set-1', reps: '10', weightKg: '12,5' }],
      },
    ],
  };
}

function validTraining(): Training {
  return {
    id: 'training-1',
    date: '2026-12-29',
    durationMinutes: 45,
    note: 'Session note',
    exercises: [
      {
        id: 'ex-1',
        catalogId: 'overhead-press',
        names: { en: 'Overhead Press', de: 'Schulterdrücken' },
        sets: [{ id: 'set-1', reps: 10, weightKg: 12.5 }],
      },
    ],
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
  };
}

function errorPaths(result: ReturnType<typeof validateTrainingInput>): string[] {
  return result.ok ? [] : result.errors.map((error) => `${error.code}@${error.path}`);
}

describe('parseWeightInput', () => {
  it('accepts integers and one decimal place with comma or dot', () => {
    expect(parseWeightInput('24')).toBe(24);
    expect(parseWeightInput('12,5')).toBe(12.5);
    expect(parseWeightInput('12.5')).toBe(12.5);
    expect(parseWeightInput('0')).toBe(0);
    expect(parseWeightInput(' 0,0 ')).toBe(0);
  });

  it('rejects negatives, multiple decimals, empty and non-numeric values', () => {
    expect(parseWeightInput('-1')).toBeNull();
    expect(parseWeightInput('12.55')).toBeNull();
    expect(parseWeightInput('12,55')).toBeNull();
    expect(parseWeightInput('')).toBeNull();
    expect(parseWeightInput('abc')).toBeNull();
    expect(parseWeightInput('.5')).toBeNull();
  });
});

describe('validateTrainingInput', () => {
  it('returns a cleaned draft for valid input', () => {
    const result = validateTrainingInput(validInput());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        date: '2026-12-29',
        durationMinutes: 45,
        note: 'Session note',
        exercises: [
          {
            id: 'ex-1',
            catalogId: 'overhead-press',
            names: { en: 'Overhead Press', de: 'Schulterdrücken' },
            sets: [{ id: 'set-1', reps: 10, weightKg: 12.5 }],
          },
        ],
      });
    }
  });

  it('treats empty duration and note as optional', () => {
    const input = validInput();
    input.durationMinutes = '   ';
    input.note = '   ';
    const result = validateTrainingInput(input);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.durationMinutes).toBeNull();
      expect(result.value.note).toBeNull();
    }
  });

  it('accepts weight zero and integer weights', () => {
    const input = validInput();
    input.exercises[0].sets = [
      { id: 's1', reps: '1', weightKg: '0' },
      { id: 's2', reps: '24', weightKg: '24' },
    ];
    const result = validateTrainingInput(input);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.exercises[0].sets.map((set) => set.weightKg)).toEqual([0, 24]);
    }
  });

  it('requires a date and rejects invalid dates', () => {
    const missing = validInput();
    missing.date = '  ';
    expect(errorPaths(validateTrainingInput(missing))).toContain('date_required@date');
    const invalid = validInput();
    invalid.date = '2026-02-30';
    expect(errorPaths(validateTrainingInput(invalid))).toContain('date_invalid@date');
    const garbage = validInput();
    garbage.date = '29.12.2026';
    expect(errorPaths(validateTrainingInput(garbage))).toContain('date_invalid@date');
  });

  it('rejects zero, negative, decimal and non-numeric durations', () => {
    for (const value of ['0', '-5', '1.5', 'abc']) {
      const input = validInput();
      input.durationMinutes = value;
      expect(errorPaths(validateTrainingInput(input))).toContain(
        'duration_invalid@durationMinutes',
      );
    }
  });

  it('requires at least one exercise', () => {
    const input = validInput();
    input.exercises = [];
    expect(errorPaths(validateTrainingInput(input))).toContain('exercise_required@exercises');
  });

  it('requires a catalog selection for each exercise', () => {
    const input = validInput();
    input.exercises[0].catalogId = null;
    input.exercises[0].names = null;
    expect(errorPaths(validateTrainingInput(input))).toContain(
      'exercise_selection_required@exercises.0.catalogId',
    );

    const unknown = validInput();
    unknown.exercises[0].catalogId = 'not-in-catalog';
    expect(errorPaths(validateTrainingInput(unknown))).toContain(
      'exercise_selection_required@exercises.0.catalogId',
    );
  });

  it('rejects empty exercise names even with a valid catalog id', () => {
    const input = validInput();
    input.exercises[0].names = { en: 'Overhead Press', de: '   ' };
    expect(errorPaths(validateTrainingInput(input))).toContain(
      'exercise_name_required@exercises.0.name',
    );
  });

  it('requires at least one set per exercise', () => {
    const input = validInput();
    input.exercises[0].sets = [];
    expect(errorPaths(validateTrainingInput(input))).toContain('set_required@exercises.0.sets');
  });

  it('rejects invalid reps', () => {
    for (const value of ['0', '-1', '1.5', '', 'abc']) {
      const input = validInput();
      input.exercises[0].sets[0].reps = value;
      expect(errorPaths(validateTrainingInput(input))).toContain(
        'reps_invalid@exercises.0.sets.0.reps',
      );
    }
  });

  it('rejects invalid weights', () => {
    for (const value of ['-1', '12.55', '12,55', 'abc', '', '.5']) {
      const input = validInput();
      input.exercises[0].sets[0].weightKg = value;
      expect(errorPaths(validateTrainingInput(input))).toContain(
        'weight_invalid@exercises.0.sets.0.weightKg',
      );
    }
  });

  it('allows a legacy catalog id when editing the same stored exercise', () => {
    const existing = validTraining();
    existing.exercises[0].catalogId = 'removed-exercise';
    existing.exercises[0].names = { en: 'Removed Press', de: 'Entferntes Drücken' };

    const input = validInput();
    input.exercises[0].catalogId = 'removed-exercise';
    input.exercises[0].names = { en: 'Removed Press', de: 'Entferntes Drücken' };

    expect(validateTrainingInput(input).ok).toBe(false);
    expect(validateTrainingInput(input, existing).ok).toBe(true);

    const switched = validInput();
    switched.exercises[0].catalogId = 'another-unknown';
    switched.exercises[0].names = { en: 'Another', de: 'Andere' };
    expect(validateTrainingInput(switched, existing).ok).toBe(false);
  });

  it('reports multiple validation errors at once', () => {
    const input = validInput();
    input.durationMinutes = '0';
    input.exercises[0].sets[0].reps = '0';
    input.exercises[0].sets[0].weightKg = '-1';
    const paths = errorPaths(validateTrainingInput(input));
    expect(paths).toEqual(
      expect.arrayContaining([
        'duration_invalid@durationMinutes',
        'reps_invalid@exercises.0.sets.0.reps',
        'weight_invalid@exercises.0.sets.0.weightKg',
      ]),
    );
  });
});

describe('validateTrainingRecord', () => {
  it('accepts a valid training record', () => {
    expect(validateTrainingRecord(validTraining()).ok).toBe(true);
  });

  it('maps record schema violations to stable error codes', () => {
    const badDate = validTraining();
    badDate.date = '2026-02-30';
    expect(validateTrainingRecord(badDate).ok).toBe(false);
    if (!validateTrainingRecord(badDate).ok) {
      expect(validateTrainingRecord(badDate)).toMatchObject({
        errors: expect.arrayContaining([{ code: 'date_invalid', path: 'date' }]),
      });
    }

    const badDuration = validTraining();
    badDuration.durationMinutes = 0;
    expect(validateTrainingRecord(badDuration)).toMatchObject({ ok: false });

    const noExercises = validTraining();
    noExercises.exercises = [];
    expect(validateTrainingRecord(noExercises)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([{ code: 'exercise_required', path: 'exercises' }]),
    });

    const badReps = validTraining();
    badReps.exercises[0].sets[0].reps = 0;
    expect(validateTrainingRecord(badReps)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([{ code: 'reps_invalid', path: 'exercises.0.sets.0.reps' }]),
    });

    const negativeWeight = validTraining();
    negativeWeight.exercises[0].sets[0].weightKg = -1;
    expect(validateTrainingRecord(negativeWeight)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([
        { code: 'weight_invalid', path: 'exercises.0.sets.0.weightKg' },
      ]),
    });

    const twoDecimals = validTraining();
    twoDecimals.exercises[0].sets[0].weightKg = 1.25;
    expect(validateTrainingRecord(twoDecimals)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([
        { code: 'weight_invalid', path: 'exercises.0.sets.0.weightKg' },
      ]),
    });

    const emptyNames = validTraining();
    emptyNames.exercises[0].names = { en: '', de: 'Schulterdrücken' };
    expect(validateTrainingRecord(emptyNames)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([
        { code: 'exercise_name_required', path: 'exercises.0.name' },
      ]),
    });

    const emptySets = validTraining();
    emptySets.exercises[0].sets = [];
    expect(validateTrainingRecord(emptySets)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([{ code: 'set_required', path: 'exercises.0.sets' }]),
    });

    const invalidRecord = clone(validTraining()) as Training;
    invalidRecord.id = '';
    invalidRecord.createdAt = '';
    expect(validateTrainingRecord(invalidRecord)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([{ code: 'invalid_record', path: 'id' }]),
    });
  });

  it('rejects unknown catalog ids on create but allows legacy ids on update', () => {
    const training = validTraining();
    training.exercises[0].catalogId = 'removed-exercise';
    training.exercises[0].names = { en: 'Removed Press', de: 'Entferntes Drücken' };

    expect(validateTrainingRecord(training)).toMatchObject({
      ok: false,
      errors: expect.arrayContaining([
        { code: 'exercise_selection_required', path: 'exercises.0.catalogId' },
      ]),
    });

    const existing = validTraining();
    existing.exercises[0].catalogId = 'removed-exercise';
    existing.exercises[0].names = { en: 'Removed Press', de: 'Entferntes Drücken' };
    expect(validateTrainingRecord(training, { existing }).ok).toBe(true);
  });
});
