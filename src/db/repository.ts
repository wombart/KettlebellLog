import { recordUsedExercises, type StorageLike } from '../domain/recentExercises';
import type { Training } from '../domain/types';
import { validateTrainingRecord, type ValidationError } from '../domain/validation';
import { db, type KettlebellDb } from './db';

export class TrainingValidationError extends Error {
  readonly errors: ValidationError[];

  constructor(errors: ValidationError[]) {
    super(`Training validation failed: ${errors.map((e) => e.code).join(', ')}`);
    this.name = 'TrainingValidationError';
    this.errors = errors;
  }
}

function newestFirst(a: Training, b: Training): number {
  if (a.date !== b.date) {
    return a.date < b.date ? 1 : -1;
  }
  if (a.createdAt !== b.createdAt) {
    return a.createdAt < b.createdAt ? 1 : -1;
  }
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}

export async function createTraining(
  training: Training,
  database: KettlebellDb = db,
  storage?: StorageLike | null,
): Promise<Training> {
  const validation = validateTrainingRecord(training);
  if (!validation.ok) {
    throw new TrainingValidationError(validation.errors);
  }
  await database.trainings.add(training);
  recordUsedExercises(
    training.exercises.map((exercise) => exercise.catalogId),
    storage,
  );
  return training;
}

export async function updateTraining(
  training: Training,
  database: KettlebellDb = db,
  storage?: StorageLike | null,
): Promise<Training> {
  const existing = await database.trainings.get(training.id);
  if (!existing) {
    throw new Error(`Training ${training.id} not found`);
  }
  const validation = validateTrainingRecord(training, { existing });
  if (!validation.ok) {
    throw new TrainingValidationError(validation.errors);
  }
  await database.trainings.put(training);
  recordUsedExercises(
    training.exercises.map((exercise) => exercise.catalogId),
    storage,
  );
  return training;
}

export async function deleteTraining(id: string, database: KettlebellDb = db): Promise<void> {
  await database.trainings.delete(id);
}

export async function getTraining(
  id: string,
  database: KettlebellDb = db,
): Promise<Training | undefined> {
  return database.trainings.get(id);
}

export async function listTrainingsByDate(
  date: string,
  database: KettlebellDb = db,
): Promise<Training[]> {
  const trainings = await database.trainings.where('date').equals(date).toArray();
  return trainings.sort(newestFirst);
}

export async function listDatesWithTrainings(database: KettlebellDb = db): Promise<string[]> {
  const keys = await database.trainings.orderBy('date').uniqueKeys();
  return (keys as string[]).slice().sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}

export async function listAllTrainings(database: KettlebellDb = db): Promise<Training[]> {
  const trainings = await database.trainings.toArray();
  return trainings.sort(newestFirst);
}
