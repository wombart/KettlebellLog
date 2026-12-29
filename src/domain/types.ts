import type { LocalizedText } from '../i18n/types';

export interface SetEntry {
  id: string;
  reps: number;
  weightKg: number;
}

export interface Exercise {
  id: string;
  catalogId: string;
  names: LocalizedText;
  sets: SetEntry[];
}

export interface Training {
  id: string;
  date: string;
  durationMinutes: number | null;
  note: string | null;
  exercises: Exercise[];
  createdAt: string;
  updatedAt: string;
}

export type TrainingDraft = Omit<Training, 'id' | 'createdAt' | 'updatedAt'>;
