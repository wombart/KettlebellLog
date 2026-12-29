export interface TrainingTotals {
  sets: number;
  reps: number;
  volumeKg: number;
}

export interface DayTotals {
  trainings: number;
  sets: number;
  reps: number;
  volumeKg: number;
}

interface SetsContainer {
  sets: { reps: number; weightKg: number }[];
}

interface ExercisesContainer {
  exercises: SetsContainer[];
}

export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100;
}

export function computeTrainingTotals(training: ExercisesContainer): TrainingTotals {
  let sets = 0;
  let reps = 0;
  let volume = 0;
  for (const exercise of training.exercises) {
    for (const set of exercise.sets) {
      sets += 1;
      reps += set.reps;
      volume += set.reps * set.weightKg;
    }
  }
  return { sets, reps, volumeKg: round2(volume) };
}

export function computeDayTotals(trainings: ExercisesContainer[]): DayTotals {
  let sets = 0;
  let reps = 0;
  let volume = 0;
  for (const training of trainings) {
    const totals = computeTrainingTotals(training);
    sets += totals.sets;
    reps += totals.reps;
    volume += totals.volumeKg;
  }
  return {
    trainings: trainings.length,
    sets,
    reps,
    volumeKg: round2(volume),
  };
}
