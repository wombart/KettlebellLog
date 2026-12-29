import { KettlebellDb } from '../db/db';
import type { Training } from '../domain/types';
import { useI18n } from '../i18n/i18n';

let dbCounter = 0;

export function createTestDb(): KettlebellDb {
  dbCounter += 1;
  return new KettlebellDb(
    `kettlebell-log-test-${Date.now()}-${dbCounter}-${Math.random().toString(36).slice(2)}`,
  );
}

export function makeTraining(overrides: Partial<Training> = {}): Training {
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
        sets: [
          { id: 'set-1', reps: 15, weightKg: 24 },
          { id: 'set-2', reps: 12, weightKg: 24 },
        ],
      },
    ],
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
    ...overrides,
  };
}

export function LanguageProbe() {
  const { setLang } = useI18n();
  return (
    <div>
      <button type="button" onClick={() => setLang('en')}>
        probe-en
      </button>
      <button type="button" onClick={() => setLang('de')}>
        probe-de
      </button>
    </div>
  );
}

export class MemoryStorage {
  data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }
}

export function setNavigatorShare(
  canShare?: (data?: ShareData) => boolean,
  share?: (data?: ShareData) => Promise<void>,
): () => void {
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
    share?: (data?: ShareData) => Promise<void>;
  };
  const originalCanShare = Object.getOwnPropertyDescriptor(nav, 'canShare');
  const originalShare = Object.getOwnPropertyDescriptor(nav, 'share');
  if (canShare) {
    Object.defineProperty(nav, 'canShare', { configurable: true, value: canShare });
  } else {
    delete (nav as { canShare?: unknown }).canShare;
  }
  if (share) {
    Object.defineProperty(nav, 'share', { configurable: true, value: share });
  } else {
    delete (nav as { share?: unknown }).share;
  }
  return () => {
    if (originalCanShare) {
      Object.defineProperty(nav, 'canShare', originalCanShare);
    } else {
      delete (nav as { canShare?: unknown }).canShare;
    }
    if (originalShare) {
      Object.defineProperty(nav, 'share', originalShare);
    } else {
      delete (nav as { share?: unknown }).share;
    }
  };
}
