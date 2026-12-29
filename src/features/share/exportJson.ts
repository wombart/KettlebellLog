import type { ShareModel } from '../../domain/shareModel';
import { makeFilename } from '../../i18n/format';

export interface JsonExportExercise {
  name: string;
  sets: { reps: number; weightKg: number }[];
}

export interface JsonExportTraining {
  id: string;
  date: string;
  durationMinutes: number | null;
  note: string | null;
  exercises: JsonExportExercise[];
  totals: { sets: number; reps: number; volumeKg: number };
}

export interface JsonExportData {
  version: 1;
  date: string;
  exportedAt: string;
  totals: { trainings: number; sets: number; reps: number; volumeKg: number };
  trainings: JsonExportTraining[];
}

export interface JsonExportResult {
  blob: Blob;
  filename: string;
  data: JsonExportData;
}

export function buildJsonExport(
  model: ShareModel,
  exportedAt: string = new Date().toISOString(),
): JsonExportData {
  return {
    version: 1,
    date: model.date,
    exportedAt,
    totals: {
      trainings: model.totals.trainings,
      sets: model.totals.sets,
      reps: model.totals.reps,
      volumeKg: model.totals.volumeKg,
    },
    trainings: model.trainings.map((training) => ({
      id: training.id,
      date: training.date,
      durationMinutes: training.durationMinutes,
      note: training.note,
      exercises: training.exercises.map((exercise) => ({
        name: exercise.name,
        sets: exercise.sets.map((set) => ({ reps: set.reps, weightKg: set.weightKg })),
      })),
      totals: {
        sets: training.totals.sets,
        reps: training.totals.reps,
        volumeKg: training.totals.volumeKg,
      },
    })),
  };
}

export function createJsonExport(
  model: ShareModel,
  exportedAt: string = new Date().toISOString(),
): JsonExportResult {
  const data = buildJsonExport(model, exportedAt);
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  return {
    blob,
    filename: makeFilename(model.date, 'json'),
    data,
  };
}
