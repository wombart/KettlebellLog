import { describe, expect, it, vi } from 'vitest';
import type { Training } from '../../domain/types';
import { buildShareModel, type ShareModel } from '../../domain/shareModel';
import { buildJsonExport, createJsonExport } from './exportJson';
import {
  buildSharePicLayout,
  SHARE_PIC_MAX_AREA,
  SHARE_PIC_MAX_DIMENSION,
  SHARE_PIC_WIDTH,
  wrapText,
  type TextMeasurer,
} from './sharePicLayout';
import { canShareFile, downloadBlob, shareFile } from './shareFile';

function makeTraining(overrides: Partial<Training> = {}): Training {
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

const fakeMeasure: TextMeasurer = {
  measureText: (text) => text.length * 18,
};

function textsOf(model: ShareModel, lang: 'en' | 'de', measure = fakeMeasure): string[] {
  return buildSharePicLayout(model, lang, measure).texts;
}

describe('buildShareModel', () => {
  it('filters by date, sorts newest first and resolves names and totals', () => {
    const first = makeTraining({
      id: 'a',
      createdAt: '2026-12-29T10:00:00.000Z',
    });
    const second = makeTraining({
      id: 'b',
      createdAt: '2026-12-29T12:00:00.000Z',
    });
    const otherDay = makeTraining({
      id: 'c',
      date: '2026-12-30',
      createdAt: '2026-12-30T10:00:00.000Z',
    });

    const model = buildShareModel('2026-12-29', [first, otherDay, second], 'en');
    expect(model.date).toBe('2026-12-29');
    expect(model.trainings.map((training) => training.id)).toEqual(['b', 'a']);
    expect(model.trainings[0].exercises[0].name).toBe('Overhead Press');
    expect(model.trainings[0].exercises[0].sets).toEqual([
      { reps: 15, weightKg: 24 },
      { reps: 12, weightKg: 24 },
    ]);
    expect(model.trainings[0].exercises[0].totals).toEqual({
      sets: 2,
      reps: 27,
      volumeKg: 648,
    });
    expect(model.trainings[0].totals).toEqual({ sets: 2, reps: 27, volumeKg: 648 });
    expect(model.totals).toEqual({ trainings: 2, sets: 4, reps: 54, volumeKg: 1296 });

    const german = buildShareModel('2026-12-29', [first, second], 'de');
    expect(german.trainings[0].exercises[0].name).toBe('Schulterdrücken');
  });

  it('does not expose internal fields in share exercises', () => {
    const model = buildShareModel('2026-12-29', [makeTraining()], 'en');
    const exercise = model.trainings[0].exercises[0] as unknown as Record<string, unknown>;
    expect(Object.keys(exercise).sort()).toEqual(['id', 'name', 'sets', 'totals']);
    expect(exercise.catalogId).toBeUndefined();
    expect(exercise.names).toBeUndefined();
  });

  it('falls back to stored snapshots for exercises removed from the catalog', () => {
    const legacy = makeTraining({
      exercises: [
        {
          id: 'ex-legacy',
          catalogId: 'removed-exercise',
          names: { en: 'Legacy Press', de: 'Alt-Drücken' },
          sets: [{ id: 's', reps: 5, weightKg: 20 }],
        },
      ],
    });
    expect(buildShareModel('2026-12-29', [legacy], 'en').trainings[0].exercises[0].name).toBe(
      'Legacy Press',
    );
    expect(buildShareModel('2026-12-29', [legacy], 'de').trainings[0].exercises[0].name).toBe(
      'Alt-Drücken',
    );
  });
});

describe('JSON export', () => {
  it('builds a versioned schema with totals and without internal fields', () => {
    const model = buildShareModel('2026-12-29', [makeTraining()], 'en');
    const data = buildJsonExport(model, '2026-12-29T12:00:00.000Z');

    expect(data).toEqual({
      version: 1,
      date: '2026-12-29',
      exportedAt: '2026-12-29T12:00:00.000Z',
      totals: { trainings: 1, sets: 2, reps: 27, volumeKg: 648 },
      trainings: [
        {
          id: 'training-1',
          date: '2026-12-29',
          durationMinutes: 45,
          note: 'Session note',
          exercises: [
            {
              name: 'Overhead Press',
              sets: [
                { reps: 15, weightKg: 24 },
                { reps: 12, weightKg: 24 },
              ],
            },
          ],
          totals: { sets: 2, reps: 27, volumeKg: 648 },
        },
      ],
    });

    const training = data.trainings[0] as unknown as Record<string, unknown>;
    expect(training.catalogId).toBeUndefined();
    expect(training.createdAt).toBeUndefined();
    expect(training.updatedAt).toBeUndefined();
    expect(Object.keys(data.trainings[0].exercises[0]).sort()).toEqual(['name', 'sets']);
    expect(Object.keys(data.trainings[0].exercises[0].sets[0]).sort()).toEqual([
      'reps',
      'weightKg',
    ]);
  });

  it('emits null for missing optional values', () => {
    const training = makeTraining({ durationMinutes: null, note: null });
    const model = buildShareModel('2026-12-29', [training], 'en');
    const data = buildJsonExport(model, '2026-12-29T12:00:00.000Z');
    expect(data.trainings[0].durationMinutes).toBeNull();
    expect(data.trainings[0].note).toBeNull();
  });

  it('localizes exercise names while keeping keys and numbers identical', async () => {
    const training = makeTraining({
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's1', reps: 10, weightKg: 12.5 }],
        },
        {
          id: 'ex-2',
          catalogId: 'removed-exercise',
          names: { en: 'Legacy Press', de: 'Alt-Drücken' },
          sets: [{ id: 's2', reps: 3, weightKg: 20 }],
        },
      ],
    });

    const enModel = buildShareModel('2026-12-29', [training], 'en');
    const deModel = buildShareModel('2026-12-29', [training], 'de');
    const enExport = createJsonExport(enModel, '2026-12-29T12:00:00.000Z');
    const deExport = createJsonExport(deModel, '2026-12-29T12:00:00.000Z');

    expect(enExport.filename).toBe('kettlebell-log-2026-12-29.json');
    expect(deExport.filename).toBe('kettlebell-log-2026-12-29.json');
    expect(enExport.blob.type).toBe('application/json');
    expect(enExport.blob.size).toBeGreaterThan(0);

    const enText = await enExport.blob.text();
    const deText = await deExport.blob.text();
    const enParsed = JSON.parse(enText);
    const deParsed = JSON.parse(deText);

    expect(enParsed.trainings[0].exercises[0].name).toBe('Overhead Press');
    expect(deParsed.trainings[0].exercises[0].name).toBe('Schulterdrücken');
    expect(enParsed.trainings[0].exercises[1].name).toBe('Legacy Press');
    expect(deParsed.trainings[0].exercises[1].name).toBe('Alt-Drücken');
    expect(deText).toContain('Schulterdrücken');
    expect(enParsed.version).toBe(deParsed.version);
    expect(enParsed.date).toBe(deParsed.date);
    expect(enParsed.totals).toEqual(deParsed.totals);
    expect(enParsed.trainings[0].totals).toEqual(deParsed.trainings[0].totals);
    expect(enParsed.trainings[0].exercises[0].sets).toEqual(
      deParsed.trainings[0].exercises[0].sets,
    );
    expect(enText).not.toContain('catalogId');
    expect(deText).not.toContain('catalogId');
  });
});

describe('wrapText', () => {
  it('wraps at words and splits overly long words by character', () => {
    const measure: TextMeasurer = { measureText: (text) => text.length * 10 };
    expect(wrapText('one two three four', 'f', 70, measure)).toEqual(['one two', 'three', 'four']);
    expect(wrapText('abcdefghij', 'f', 40, measure)).toEqual(['abcd', 'efgh', 'ij']);
    expect(wrapText('a\n\nb', 'f', 100, measure)).toEqual(['a', '', 'b']);
  });
});

describe('sharePic layout', () => {
  it('renders all English content and labels', () => {
    const model = buildShareModel('2026-12-29', [makeTraining()], 'en');
    const layout = buildSharePicLayout(model, 'en', fakeMeasure);
    const joined = layout.texts.join(' | ');

    expect(layout.logicalWidth).toBe(SHARE_PIC_WIDTH);
    expect(layout.scale).toBe(1);
    expect(joined).toContain('Kettlebell Log');
    expect(joined).toContain('29 Dec 2026');
    expect(joined).toContain('Training 1');
    expect(joined).toContain('45 min');
    expect(joined).toContain('Note: Session note');
    expect(joined).toContain('Overhead Press');
    expect(joined).toContain('Set 1: 15 × 24 kg');
    expect(joined).toContain('Set 2: 12 × 24 kg');
    expect(joined).toContain('2 sets · 27 reps · 648 kg');
    expect(joined).toContain('Day summary');
    expect(joined).toContain('1 training · 2 sets · 27 reps · 648 kg');
    expect(layout.commands.some((command) => command.type === 'rect')).toBe(true);
    expect(layout.commands.every((command) => command.type === 'text' || command.type === 'rect')).toBe(
      true,
    );
  });

  it('renders all German content, names and formats', () => {
    const training = makeTraining({
      note: 'Größe & Technik: zügig',
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's1', reps: 15, weightKg: 12.5 }],
        },
      ],
    });
    const model = buildShareModel('2026-12-29', [training], 'de');
    const layout = buildSharePicLayout(model, 'de', fakeMeasure);
    const joined = layout.texts.join(' | ');
    const joinedSpaces = layout.texts.join(' ');

    expect(joined).toContain('29.12.2026');
    expect(joined).toContain('Training 1');
    expect(joined).toContain('Notiz: Größe & Technik: zügig');
    expect(joined).toContain('Schulterdrücken');
    expect(joined).toContain('Satz 1: 15 × 12,5 kg');
    expect(joined).toContain('1 Satz · 15 Wiederholungen · 187,5 kg');
    expect(joined).toContain('Tageszusammenfassung');
    expect(joinedSpaces).toContain('1 Training · 1 Satz · 15 Wiederholungen · 187,5 kg');
  });

  it('formats English decimal weights with a dot', () => {
    const training = makeTraining({
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's1', reps: 1, weightKg: 12.5 }],
        },
      ],
    });
    const model = buildShareModel('2026-12-29', [training], 'en');
    expect(textsOf(model, 'en').join(' | ')).toContain('Set 1: 1 × 12.5 kg');
  });

  it('grows taller with more content and keeps every line', () => {
    const one = buildSharePicLayout(
      buildShareModel('2026-12-29', [makeTraining({ id: 'a' })], 'en'),
      'en',
      fakeMeasure,
    );
    const longNote = Array.from({ length: 30 }, (_, index) => `wort${index}`).join(' ');
    const three = buildSharePicLayout(
      buildShareModel(
        '2026-12-29',
        [
          makeTraining({ id: 'a', createdAt: '2026-12-29T10:00:00.000Z', note: longNote }),
          makeTraining({ id: 'b', createdAt: '2026-12-29T11:00:00.000Z', note: longNote }),
          makeTraining({ id: 'c', createdAt: '2026-12-29T12:00:00.000Z', note: longNote }),
        ],
        'en',
      ),
      'en',
      fakeMeasure,
    );
    expect(three.logicalHeight).toBeGreaterThan(one.logicalHeight);
    expect(three.texts).toContain('Training 1');
    expect(three.texts).toContain('Training 3');
    expect(three.texts.join(' ')).toContain('wort29');
    expect(three.texts.filter((text) => text.startsWith('Set 1:'))).toHaveLength(3);
  });

  it('scales down instead of clipping when content exceeds canvas limits', () => {
    const longNote = 'Training '.repeat(220).trim();
    const trainings = Array.from({ length: 36 }, (_, index) =>
      makeTraining({
        id: `t-${index}`,
        createdAt: new Date(Date.UTC(2026, 11, 29, 10, 0, index)).toISOString(),
        note: longNote,
      }),
    );
    const model = buildShareModel('2026-12-29', trainings, 'en');
    const layout = buildSharePicLayout(model, 'en', fakeMeasure);

    expect(layout.logicalHeight).toBeGreaterThan(SHARE_PIC_MAX_DIMENSION);
    expect(layout.scale).toBeLessThan(1);
    expect(layout.height).toBeLessThanOrEqual(SHARE_PIC_MAX_DIMENSION);
    expect(layout.width).toBeLessThanOrEqual(SHARE_PIC_MAX_DIMENSION);
    expect(layout.width * layout.height).toBeLessThanOrEqual(SHARE_PIC_MAX_AREA);
    expect(layout.texts).toContain('Training 36');
    expect(layout.texts.filter((text) => text.startsWith('Set 2:'))).toHaveLength(36);
  });
});

function setNavigatorShare(canShare?: (data?: ShareData) => boolean, share?: (data?: ShareData) => Promise<void>) {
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

describe('shareFile and download', () => {
  it('downloads via a temporary anchor with the given file name', () => {
    const clicked: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push({ download: this.download, href: this.href });
    });
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    downloadBlob(new Blob(['data'], { type: 'text/plain' }), 'kettlebell-log-2026-12-29.txt');

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(clicked).toEqual([
      { download: 'kettlebell-log-2026-12-29.txt', href: 'blob:mock-url' },
    ]);
    expect(revokeSpy).not.toThrow();
  });

  it('detects unsupported sharing gracefully', () => {
    const restore = setNavigatorShare(undefined, undefined);
    try {
      const file = new File(['x'], 'a.png', { type: 'image/png' });
      expect(canShareFile(file)).toBe(false);
    } finally {
      restore();
    }
  });

  it('treats a throwing canShare as unsupported', () => {
    const restore = setNavigatorShare(
      () => {
        throw new Error('nope');
      },
      async () => undefined,
    );
    try {
      expect(canShareFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBe(false);
    } finally {
      restore();
    }
  });

  it('shares a PNG file through the Web Share API when supported', async () => {
    const share = vi.fn(async (_data?: ShareData) => undefined);
    const canShare = vi.fn(() => true);
    const restore = setNavigatorShare(canShare, share);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      const blob = new Blob(['png'], { type: 'image/png' });
      await expect(
        shareFile(blob, 'kettlebell-log-2026-12-29.png', 'image/png', 'SharePic'),
      ).resolves.toBe('shared');
      expect(share).toHaveBeenCalledTimes(1);
      const arg = share.mock.calls[0][0]!;
      expect(arg.title).toBe('SharePic');
      expect(arg.files).toHaveLength(1);
      expect(arg.files?.[0].name).toBe('kettlebell-log-2026-12-29.png');
      expect(arg.files?.[0].type).toBe('image/png');
      expect(clickSpy).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });

  it('returns aborted on AbortError without downloading or throwing', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('Aborted', 'AbortError');
    });
    const restore = setNavigatorShare(() => true, share);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      const blob = new Blob(['png'], { type: 'image/png' });
      await expect(
        shareFile(blob, 'kettlebell-log-2026-12-29.png', 'image/png'),
      ).resolves.toBe('aborted');
      expect(clickSpy).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });

  it('falls back to download when sharing is unavailable', async () => {
    const restore = setNavigatorShare(() => false, vi.fn(async () => undefined));
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download);
    });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-json');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    try {
      const blob = new Blob(['{}'], { type: 'application/json' });
      await expect(
        shareFile(blob, 'kettlebell-log-2026-12-29.json', 'application/json'),
      ).resolves.toBe('downloaded');
      expect(clicked).toEqual(['kettlebell-log-2026-12-29.json']);
    } finally {
      restore();
    }
  });
});
