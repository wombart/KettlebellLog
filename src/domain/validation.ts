import { z } from 'zod';
import type { LocalizedText } from '../i18n/types';
import { isValidIsoDate } from './date';
import { getExerciseById } from './exerciseCatalog';
import type { Training, TrainingDraft } from './types';

export type ValidationErrorCode =
  | 'date_required'
  | 'date_invalid'
  | 'duration_invalid'
  | 'exercise_required'
  | 'exercise_selection_required'
  | 'exercise_name_required'
  | 'set_required'
  | 'reps_invalid'
  | 'weight_invalid'
  | 'invalid_record';

export interface ValidationError {
  code: ValidationErrorCode;
  path: string;
}

export interface SetInput {
  id: string;
  reps: string;
  weightKg: string;
}

export interface ExerciseInput {
  id: string;
  catalogId: string | null;
  names: LocalizedText | null;
  sets: SetInput[];
}

export interface TrainingInput {
  date: string;
  durationMinutes: string;
  note: string;
  exercises: ExerciseInput[];
}

export type InputValidationResult =
  | { ok: true; value: TrainingDraft }
  | { ok: false; errors: ValidationError[] };

export type RecordValidationResult =
  | { ok: true }
  | { ok: false; errors: ValidationError[] };

const REPS_PATTERN = /^\d+$/;
const WEIGHT_PATTERN = /^\d+(?:[.,]\d)?$/;

export function parseWeightInput(raw: string): number | null {
  const value = raw.trim();
  if (!WEIGHT_PATTERN.test(value)) {
    return null;
  }
  return Number(value.replace(',', '.'));
}

function parsePositiveInteger(raw: string): number | null {
  const value = raw.trim();
  if (!REPS_PATTERN.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return parsed > 0 ? parsed : null;
}

function legacyCatalogIdAllowed(
  exercise: { id: string; catalogId: string },
  existing?: Training,
): boolean {
  return Boolean(
    existing?.exercises.some(
      (candidate) => candidate.id === exercise.id && candidate.catalogId === exercise.catalogId,
    ),
  );
}

export function validateTrainingInput(
  input: TrainingInput,
  existing?: Training,
): InputValidationResult {
  const errors: ValidationError[] = [];

  const rawDate = input.date.trim();
  let date = '';
  if (!rawDate) {
    errors.push({ code: 'date_required', path: 'date' });
  } else if (!isValidIsoDate(rawDate)) {
    errors.push({ code: 'date_invalid', path: 'date' });
  } else {
    date = rawDate;
  }

  const rawDuration = input.durationMinutes.trim();
  let durationMinutes: number | null = null;
  if (rawDuration !== '') {
    const parsed = parsePositiveInteger(rawDuration);
    if (parsed === null) {
      errors.push({ code: 'duration_invalid', path: 'durationMinutes' });
    } else {
      durationMinutes = parsed;
    }
  }

  const trimmedNote = input.note.trim();
  const note = trimmedNote === '' ? null : trimmedNote;

  const exercises: TrainingDraft['exercises'] = [];

  if (input.exercises.length === 0) {
    errors.push({ code: 'exercise_required', path: 'exercises' });
  }

  input.exercises.forEach((exercise, exerciseIndex) => {
    const base = `exercises.${exerciseIndex}`;
    const catalogId = exercise.catalogId?.trim() ?? '';
    const hasNames = Boolean(
      exercise.names && exercise.names.en.trim() !== '' && exercise.names.de.trim() !== '',
    );

    if (!catalogId || !exercise.names) {
      errors.push({ code: 'exercise_selection_required', path: `${base}.catalogId` });
    } else {
      const definition = getExerciseById(catalogId);
      if (!definition && !legacyCatalogIdAllowed({ id: exercise.id, catalogId }, existing)) {
        errors.push({ code: 'exercise_selection_required', path: `${base}.catalogId` });
      }
      if (!hasNames) {
        errors.push({ code: 'exercise_name_required', path: `${base}.name` });
      }
    }

    if (exercise.sets.length === 0) {
      errors.push({ code: 'set_required', path: `${base}.sets` });
    }

    const sets: TrainingDraft['exercises'][number]['sets'] = [];
    exercise.sets.forEach((set, setIndex) => {
      const setBase = `${base}.sets.${setIndex}`;
      const reps = parsePositiveInteger(set.reps);
      if (reps === null) {
        errors.push({ code: 'reps_invalid', path: `${setBase}.reps` });
      }
      const weightKg = parseWeightInput(set.weightKg);
      if (weightKg === null) {
        errors.push({ code: 'weight_invalid', path: `${setBase}.weightKg` });
      }
      if (reps !== null && weightKg !== null) {
        sets.push({ id: set.id, reps, weightKg });
      }
    });

    if (catalogId && exercise.names && hasNames) {
      exercises.push({
        id: exercise.id,
        catalogId,
        names: { en: exercise.names.en.trim(), de: exercise.names.de.trim() },
        sets,
      });
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { date, durationMinutes, note, exercises },
  };
}

const weightSchema = z
  .number()
  .nonnegative()
  .refine((value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9);

const setEntrySchema = z.object({
  id: z.string().min(1),
  reps: z.number().int().positive(),
  weightKg: weightSchema,
});

const localizedTextSchema = z.object({
  en: z.string().trim().min(1),
  de: z.string().trim().min(1),
});

const exerciseSchema = z.object({
  id: z.string().min(1),
  catalogId: z.string().min(1),
  names: localizedTextSchema,
  sets: z.array(setEntrySchema).min(1),
});

const trainingRecordSchema = z.object({
  id: z.string().min(1),
  date: z.string().refine(isValidIsoDate),
  durationMinutes: z.number().int().positive().nullable(),
  note: z.string().nullable(),
  exercises: z.array(exerciseSchema).min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

function mapRecordIssue(issue: { path: PropertyKey[] }): ValidationError {
  const segments = issue.path.map((segment) => String(segment));
  if (segments[0] === 'date') {
    return { code: 'date_invalid', path: 'date' };
  }
  if (segments[0] === 'durationMinutes') {
    return { code: 'duration_invalid', path: 'durationMinutes' };
  }
  if (segments[0] === 'exercises') {
    const exerciseIndex = segments[1];
    if (exerciseIndex === undefined) {
      return { code: 'exercise_required', path: 'exercises' };
    }
    const base = `exercises.${exerciseIndex}`;
    if (segments[2] === 'catalogId' || segments[2] === 'id') {
      return { code: 'exercise_selection_required', path: `${base}.catalogId` };
    }
    if (segments[2] === 'names') {
      return { code: 'exercise_name_required', path: `${base}.name` };
    }
    if (segments[2] === 'sets') {
      const setIndex = segments[3];
      if (setIndex === undefined) {
        return { code: 'set_required', path: `${base}.sets` };
      }
      const setBase = `${base}.sets.${setIndex}`;
      if (segments[4] === 'reps') {
        return { code: 'reps_invalid', path: `${setBase}.reps` };
      }
      if (segments[4] === 'weightKg') {
        return { code: 'weight_invalid', path: `${setBase}.weightKg` };
      }
      if (segments[4] === 'id') {
        return { code: 'invalid_record', path: setBase };
      }
    }
  }
  return {
    code: 'invalid_record',
    path: segments.length > 0 ? segments.join('.') : 'record',
  };
}

export function validateTrainingRecord(
  training: Training,
  options: { existing?: Training | null } = {},
): RecordValidationResult {
  const parsed = trainingRecordSchema.safeParse(training);
  const errors: ValidationError[] = [];
  const seen = new Set<string>();

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const mapped = mapRecordIssue(issue);
      const key = `${mapped.code}:${mapped.path}`;
      if (!seen.has(key)) {
        seen.add(key);
        errors.push(mapped);
      }
    }
  }

  training.exercises.forEach((exercise, exerciseIndex) => {
    if (
      getExerciseById(exercise.catalogId) === undefined &&
      !legacyCatalogIdAllowed(exercise, options.existing ?? undefined)
    ) {
      const mapped = {
        code: 'exercise_selection_required' as const,
        path: `exercises.${exerciseIndex}.catalogId`,
      };
      const key = `${mapped.code}:${mapped.path}`;
      if (!seen.has(key)) {
        seen.add(key);
        errors.push(mapped);
      }
    }
  });

  return errors.length > 0 ? { ok: false, errors } : { ok: true };
}
