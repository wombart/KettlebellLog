import type { Language, LocalizedText } from '../i18n/types';

export type ExerciseCategoryId =
  | 'schwung-reissen'
  | 'druecken-stossen'
  | 'kniebeuge-ausfallschritt'
  | 'heben-ziehen'
  | 'rotation-core'
  | 'tragen-gehen';

export interface ExerciseCategory {
  id: ExerciseCategoryId;
  name: LocalizedText;
  order: number;
}

export interface ExerciseDefinition {
  id: string;
  name: LocalizedText;
  categoryId: ExerciseCategoryId;
}

export const CATEGORIES: readonly ExerciseCategory[] = [
  {
    id: 'schwung-reissen',
    name: { en: 'Swings & Snatches', de: 'Schwung & Reißen' },
    order: 1,
  },
  {
    id: 'druecken-stossen',
    name: { en: 'Pressing & Jerks', de: 'Drücken & Stoßen' },
    order: 2,
  },
  {
    id: 'kniebeuge-ausfallschritt',
    name: { en: 'Squats & Lunges', de: 'Kniebeuge & Ausfallschritt' },
    order: 3,
  },
  {
    id: 'heben-ziehen',
    name: { en: 'Lifting & Pulling', de: 'Heben & Ziehen' },
    order: 4,
  },
  {
    id: 'rotation-core',
    name: { en: 'Rotation & Core', de: 'Rotation & Core' },
    order: 5,
  },
  {
    id: 'tragen-gehen',
    name: { en: 'Carries & Walks', de: 'Tragen & Gehen' },
    order: 6,
  },
];

function exercise(
  id: string,
  en: string,
  de: string,
  categoryId: ExerciseCategoryId,
): ExerciseDefinition {
  return { id, name: { en, de }, categoryId };
}

export const EXERCISES: readonly ExerciseDefinition[] = [
  exercise('kettlebell-swing', 'Kettlebell Swing', 'Kettlebell Swing', 'schwung-reissen'),
  exercise('single-arm-swing', 'Single-Arm Swing', 'Einarmiger Swing', 'schwung-reissen'),
  exercise('american-swing', 'American Swing', 'Amerikanischer Swing', 'schwung-reissen'),
  exercise('kettlebell-snatch', 'Kettlebell Snatch', 'Kettlebell Snatch', 'schwung-reissen'),
  exercise('high-pull', 'High Pull', 'High Pull', 'schwung-reissen'),

  exercise('overhead-press', 'Overhead Press', 'Schulterdrücken', 'druecken-stossen'),
  exercise('push-press', 'Push Press', 'Push Press', 'druecken-stossen'),
  exercise('kettlebell-jerk', 'Kettlebell Jerk', 'Kettlebell Jerk', 'druecken-stossen'),
  exercise('floor-press', 'Floor Press', 'Floor Press', 'druecken-stossen'),
  exercise('lateral-raise', 'Lateral Raise', 'Seitheben', 'druecken-stossen'),

  exercise('goblet-squat', 'Goblet Squat', 'Goblet Squat', 'kniebeuge-ausfallschritt'),
  exercise('front-squat', 'Front Squat', 'Front Squat', 'kniebeuge-ausfallschritt'),
  exercise('lunge', 'Lunge', 'Ausfallschritt', 'kniebeuge-ausfallschritt'),
  exercise('split-squat', 'Split Squat', 'Split Squat', 'kniebeuge-ausfallschritt'),
  exercise('step-up', 'Step-Up', 'Step-Up', 'kniebeuge-ausfallschritt'),

  exercise('deadlift', 'Deadlift', 'Kreuzheben', 'heben-ziehen'),
  exercise('sumo-deadlift', 'Sumo Deadlift', 'Sumo-Kreuzheben', 'heben-ziehen'),
  exercise('kettlebell-row', 'Kettlebell Row', 'Kettlebell Rudern', 'heben-ziehen'),
  exercise('kettlebell-clean', 'Kettlebell Clean', 'Kettlebell Clean', 'heben-ziehen'),

  exercise('turkish-get-up', 'Turkish Get-Up', 'Turkish Get-Up', 'rotation-core'),
  exercise('windmill', 'Windmill', 'Windmill', 'rotation-core'),
  exercise('russian-twist', 'Russian Twist', 'Russian Twist', 'rotation-core'),
  exercise('halo', 'Halo', 'Halo', 'rotation-core'),
  exercise('figure-8', 'Figure 8', 'Figure 8', 'rotation-core'),
  exercise('around-the-world', 'Around the World', 'Around the World', 'rotation-core'),

  exercise('farmers-carry', "Farmer's Carry", "Farmer's Carry", 'tragen-gehen'),
  exercise('suitcase-carry', 'Suitcase Carry', 'Suitcase Carry', 'tragen-gehen'),
  exercise('racked-carry', 'Racked Carry', 'Racked Carry', 'tragen-gehen'),
  exercise('overhead-carry', 'Overhead Carry', 'Overhead Carry', 'tragen-gehen'),
];

const exerciseById = new Map<string, ExerciseDefinition>(EXERCISES.map((e) => [e.id, e]));
const categoryById = new Map<string, ExerciseCategory>(CATEGORIES.map((c) => [c.id, c]));

export function getExerciseById(id: string): ExerciseDefinition | undefined {
  return exerciseById.get(id);
}

export function getCategoryById(id: string): ExerciseCategory | undefined {
  return categoryById.get(id);
}

export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');
}

export function searchExercises(
  query: string,
  categoryId: ExerciseCategoryId | null | undefined,
  lang: Language,
): ExerciseDefinition[] {
  const needle = normalizeForSearch(query.trim());
  return EXERCISES.filter((definition) => {
    if (categoryId && definition.categoryId !== categoryId) {
      return false;
    }
    if (!needle) {
      return true;
    }
    return normalizeForSearch(definition.name[lang]).includes(needle);
  });
}
