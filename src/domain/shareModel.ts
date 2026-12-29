import type { Language, LocalizedText } from '../i18n/types';
import { getExerciseById } from './exerciseCatalog';
import {
  computeDayTotals,
  computeTrainingTotals,
  type DayTotals,
  type TrainingTotals,
} from './totals';
import type { Exercise, Training } from './types';

export interface ShareSet {
  reps: number;
  weightKg: number;
}

export interface ShareExercise {
  id: string;
  name: string;
  sets: ShareSet[];
  totals: TrainingTotals;
}

export interface ShareTraining {
  id: string;
  date: string;
  durationMinutes: number | null;
  note: string | null;
  exercises: ShareExercise[];
  totals: TrainingTotals;
}

export interface ShareModel {
  date: string;
  trainings: ShareTraining[];
  totals: DayTotals;
}

export type ExerciseLookup = (id: string) => { name: LocalizedText } | undefined;

export function resolveExerciseName(
  exercise: Pick<Exercise, 'catalogId' | 'names'>,
  lang: Language,
  lookup: ExerciseLookup = getExerciseById,
): string {
  const definition = lookup(exercise.catalogId);
  return definition ? definition.name[lang] : exercise.names[lang];
}

export function buildShareModel(
  date: string,
  trainings: Training[],
  lang: Language,
  lookup: ExerciseLookup = getExerciseById,
): ShareModel {
  const sorted = trainings
    .filter((training) => training.date === date)
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));

  const shareTrainings: ShareTraining[] = sorted.map((training) => ({
    id: training.id,
    date: training.date,
    durationMinutes: training.durationMinutes,
    note: training.note,
    exercises: training.exercises.map((exercise) => ({
      id: exercise.id,
      name: resolveExerciseName(exercise, lang, lookup),
      sets: exercise.sets.map((set) => ({ reps: set.reps, weightKg: set.weightKg })),
      totals: computeTrainingTotals({ exercises: [{ sets: exercise.sets }] }),
    })),
    totals: computeTrainingTotals(training),
  }));

  return {
    date,
    trainings: shareTrainings,
    totals: computeDayTotals(sorted),
  };
}
