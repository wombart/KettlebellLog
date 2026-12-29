import Dexie, { type Table } from 'dexie';
import type { Training } from '../domain/types';

export class KettlebellDb extends Dexie {
  trainings!: Table<Training, string>;

  constructor(name = 'kettlebell-log') {
    super(name);
    this.version(1).stores({
      trainings: 'id, date',
    });
  }
}

export const db = new KettlebellDb();
