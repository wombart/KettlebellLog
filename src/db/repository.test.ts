import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { StorageLike } from '../domain/recentExercises';
import { getRecentExerciseIds, RECENT_EXERCISES_STORAGE_KEY } from '../domain/recentExercises';
import type { Training } from '../domain/types';
import { KettlebellDb } from './db';
import {
  createTraining,
  deleteTraining,
  getTraining,
  listAllTrainings,
  listDatesWithTrainings,
  listTrainingsByDate,
  TrainingValidationError,
  updateTraining,
} from './repository';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

let counter = 0;
const openDatabases: KettlebellDb[] = [];

function createDb(name?: string): KettlebellDb {
  counter += 1;
  const database = new KettlebellDb(name ?? `kettlebell-log-test-${counter}-${Date.now()}`);
  openDatabases.push(database);
  return database;
}

function makeTraining(overrides: Partial<Training> = {}): Training {
  return {
    id: `training-${Math.random().toString(36).slice(2)}`,
    date: '2026-12-29',
    durationMinutes: 45,
    note: 'Session',
    exercises: [
      {
        id: 'ex-1',
        catalogId: 'overhead-press',
        names: { en: 'Overhead Press', de: 'Schulterdrücken' },
        sets: [
          { id: 'set-1', reps: 15, weightKg: 24 },
          { id: 'set-2', reps: 12, weightKg: 24 },
        ],
      },
    ],
    createdAt: new Date(2026, 11, 29, 10, 0, 0).toISOString(),
    updatedAt: new Date(2026, 11, 29, 10, 0, 0).toISOString(),
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(async () => {
  while (openDatabases.length > 0) {
    const database = openDatabases.pop()!;
    database.close();
    await database.delete();
  }
});

describe('repository CRUD', () => {
  it('creates, reads, updates and deletes trainings with localized names and catalog id', async () => {
    const database = createDb();
    const storage = new MemoryStorage();
    const training = makeTraining({ id: 't-1' });

    await createTraining(training, database, storage);
    const stored = await getTraining('t-1', database);
    expect(stored).toEqual(training);
    expect(stored?.exercises[0].catalogId).toBe('overhead-press');
    expect(stored?.exercises[0].names).toEqual({
      en: 'Overhead Press',
      de: 'Schulterdrücken',
    });

    const updated = {
      ...training,
      durationMinutes: 60,
      updatedAt: new Date(2026, 11, 29, 11, 0, 0).toISOString(),
      exercises: [
        {
          ...training.exercises[0],
          sets: [{ id: 'set-1', reps: 10, weightKg: 24 }],
        },
      ],
    };
    await updateTraining(updated, database, storage);
    expect(await getTraining('t-1', database)).toEqual(updated);

    await deleteTraining('t-1', database);
    expect(await getTraining('t-1', database)).toBeUndefined();
  });

  it('persists data after reopening the database and lists in the required order', async () => {
    const name = `kettlebell-log-reopen-${Date.now()}`;
    const database = createDb(name);
    const storage = new MemoryStorage();

    const dayA = makeTraining({
      id: 'a',
      date: '2026-12-29',
      createdAt: '2026-12-29T10:00:00.000Z',
    });
    const dayB = makeTraining({
      id: 'b',
      date: '2026-12-31',
      createdAt: '2026-12-31T08:00:00.000Z',
    });
    const dayALater = makeTraining({
      id: 'c',
      date: '2026-12-29',
      createdAt: '2026-12-29T18:00:00.000Z',
    });
    const dayOld = makeTraining({
      id: 'd',
      date: '2026-12-27',
      createdAt: '2026-12-27T09:00:00.000Z',
    });

    await createTraining(dayA, database, storage);
    await createTraining(dayB, database, storage);
    await createTraining(dayALater, database, storage);
    await createTraining(dayOld, database, storage);

    expect((await listTrainingsByDate('2026-12-29', database)).map((t) => t.id)).toEqual([
      'c',
      'a',
    ]);
    expect((await listAllTrainings(database)).map((t) => t.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(await listDatesWithTrainings(database)).toEqual([
      '2026-12-31',
      '2026-12-29',
      '2026-12-27',
    ]);

    database.close();
    const reopened = createDb(name);
    expect((await listAllTrainings(reopened)).map((t) => t.id)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('validates before writing and leaves the database unchanged on failure', async () => {
    const database = createDb();
    const storage = new MemoryStorage();
    const invalid = makeTraining({
      id: 'bad',
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'not-a-catalog-id',
          names: { en: 'Nope', de: 'Nope' },
          sets: [{ id: 's', reps: 10, weightKg: 24 }],
        },
      ],
    });
    await expect(createTraining(invalid, database, storage)).rejects.toBeInstanceOf(
      TrainingValidationError,
    );
    expect(await listAllTrainings(database)).toEqual([]);
    expect(storage.getItem(RECENT_EXERCISES_STORAGE_KEY)).toBeNull();

    const zeroReps = makeTraining({
      id: 'zero',
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's', reps: 0, weightKg: 24 }],
        },
      ],
    });
    await expect(createTraining(zeroReps, database, storage)).rejects.toBeInstanceOf(
      TrainingValidationError,
    );
    expect(await listAllTrainings(database)).toEqual([]);
  });

  it('rejects invalid updates without changing the stored training or recents', async () => {
    const database = createDb();
    const storage = new MemoryStorage();
    const training = makeTraining({ id: 't-1' });
    await createTraining(training, database, storage);
    const recentsBefore = getRecentExerciseIds(storage);

    const invalid = {
      ...training,
      exercises: [
        {
          ...training.exercises[0],
          sets: [{ id: 's', reps: 0, weightKg: 24 }],
        },
      ],
      updatedAt: '2026-12-29T12:00:00.000Z',
    };
    await expect(updateTraining(invalid, database, storage)).rejects.toBeInstanceOf(
      TrainingValidationError,
    );
    expect(await getTraining('t-1', database)).toEqual(training);
    expect(getRecentExerciseIds(storage)).toEqual(recentsBefore);
  });

  it('allows editing a stored training whose catalog entry was removed', async () => {
    const database = createDb();
    const storage = new MemoryStorage();
    const legacy: Training = makeTraining({
      id: 'legacy',
      exercises: [
        {
          id: 'ex-legacy',
          catalogId: 'removed-exercise',
          names: { en: 'Removed Press', de: 'Entferntes Drücken' },
          sets: [{ id: 'set-1', reps: 10, weightKg: 20 }],
        },
      ],
    });
    // Simulate pre-existing data whose catalog entry no longer exists.
    await database.trainings.add(legacy);
    const updated: Training = {
      ...legacy,
      updatedAt: '2026-12-29T13:00:00.000Z',
      exercises: [
        {
          ...legacy.exercises[0],
          sets: [{ id: 'set-1', reps: 12, weightKg: 20 }],
        },
      ],
    };
    await expect(updateTraining(updated, database, storage)).resolves.toEqual(updated);

    const switchedToUnknown: Training = {
      ...updated,
      exercises: [
        {
          ...updated.exercises[0],
          catalogId: 'another-unknown',
          names: { en: 'Another', de: 'Andere' },
        },
      ],
    };
    await expect(
      updateTraining(switchedToUnknown, database, storage),
    ).rejects.toBeInstanceOf(TrainingValidationError);
  });

  it('fails to update a training that does not exist', async () => {
    const database = createDb();
    await expect(updateTraining(makeTraining({ id: 'missing' }), database)).rejects.toThrow(
      'not found',
    );
  });
});

describe('repository recents', () => {
  it('records used catalog ids after successful creates and updates', async () => {
    const database = createDb();
    const storage = new MemoryStorage();

    await createTraining(makeTraining({ id: 't1' }), database, storage);
    expect(getRecentExerciseIds(storage)).toEqual(['overhead-press']);

    await createTraining(
      makeTraining({
        id: 't2',
        exercises: [
          {
            id: 'ex-2',
            catalogId: 'kettlebell-swing',
            names: { en: 'Kettlebell Swing', de: 'Kettlebell Swing' },
            sets: [{ id: 's1', reps: 10, weightKg: 24 }],
          },
          {
            id: 'ex-3',
            catalogId: 'overhead-press',
            names: { en: 'Overhead Press', de: 'Schulterdrücken' },
            sets: [{ id: 's2', reps: 10, weightKg: 20 }],
          },
        ],
      }),
      database,
      storage,
    );
    expect(getRecentExerciseIds(storage)).toEqual(['kettlebell-swing', 'overhead-press']);

    const swingTraining = await getTraining('t2', database);
    await updateTraining(
      {
        ...swingTraining!,
        exercises: [
          {
            id: 'ex-2',
            catalogId: 'goblet-squat',
            names: { en: 'Goblet Squat', de: 'Goblet Squat' },
            sets: [{ id: 's1', reps: 12, weightKg: 24 }],
          },
        ],
        updatedAt: '2026-12-29T14:00:00.000Z',
      },
      database,
      storage,
    );
    expect(getRecentExerciseIds(storage)).toEqual([
      'goblet-squat',
      'kettlebell-swing',
      'overhead-press',
    ]);
  });

  it('ignores corrupt recents data in localStorage', () => {
    const storage = new MemoryStorage();
    storage.setItem(RECENT_EXERCISES_STORAGE_KEY, '{broken');
    expect(getRecentExerciseIds(storage)).toEqual([]);
  });
});
