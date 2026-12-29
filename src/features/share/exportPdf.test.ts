import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import { PDFParse } from 'pdf-parse';
import { buildShareModel } from '../../domain/shareModel';
import type { Training } from '../../domain/types';
import { makeTraining } from '../../test/helpers';
import { createPdfBlob } from './exportPdf';

async function extractPdf(blob: Blob) {
  const buffer = Buffer.from(await blob.arrayBuffer());
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return {
      buffer,
      total: result.total,
      raw: result.text,
      norm: result.text.replace(/\s+/g, ' '),
    };
  } finally {
    await parser.destroy();
  }
}

function sampleModel(lang: 'en' | 'de') {
  const training = makeTraining({
    date: '2026-12-29',
    durationMinutes: 45,
    note: 'Größe & Technik: zügig',
    exercises: [
      {
        id: 'ex-1',
        catalogId: 'overhead-press',
        names: { en: 'Overhead Press', de: 'Schulterdrücken' },
        sets: [
          { id: 's1', reps: 15, weightKg: 12.5 },
          { id: 's2', reps: 12, weightKg: 12.5 },
        ],
      },
    ],
  });
  return buildShareModel('2026-12-29', [training], lang);
}

describe('createPdfBlob', () => {
  it('creates an English PDF with local formats, names and totals', async () => {
    const blob = await createPdfBlob(sampleModel('en'), 'en');
    expect(blob.type).toBe('application/pdf');
    const pdf = await extractPdf(blob);

    expect(pdf.buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.total).toBe(1);
    expect(pdf.norm).toContain('Kettlebell Log');
    expect(pdf.norm).toContain('29 Dec 2026');
    expect(pdf.norm).toContain('Training 1');
    expect(pdf.norm).toContain('Duration: 45 min');
    expect(pdf.norm).toContain('Note: Größe & Technik: zügig');
    expect(pdf.norm).toContain('Overhead Press');
    expect(pdf.norm).toContain('Set 1: 15 × 12.5 kg');
    expect(pdf.norm).toContain('Set 2: 12 × 12.5 kg');
    expect(pdf.norm).toContain('2 sets · 27 reps · 337.5 kg');
    expect(pdf.norm).toContain('Day summary');
    expect(pdf.norm).toContain('1 training · 2 sets · 27 reps · 337.5 kg');
    expect(pdf.norm).toContain('Page 1 of 1');
  });

  it('creates a German PDF with local formats, names and labels', async () => {
    const blob = await createPdfBlob(sampleModel('de'), 'de');
    const pdf = await extractPdf(blob);

    expect(pdf.norm).toContain('29.12.2026');
    expect(pdf.norm).toContain('Training 1');
    expect(pdf.norm).toContain('Dauer: 45 min');
    expect(pdf.norm).toContain('Notiz: Größe & Technik: zügig');
    expect(pdf.norm).toContain('Schulterdrücken');
    expect(pdf.norm).toContain('Satz 1: 15 × 12,5 kg');
    expect(pdf.norm).toContain('Satz 2: 12 × 12,5 kg');
    expect(pdf.norm).toContain('2 Sätze · 27 Wiederholungen · 337,5 kg');
    expect(pdf.norm).toContain('Tageszusammenfassung');
    expect(pdf.norm).toContain('1 Training · 2 Sätze · 27 Wiederholungen · 337,5 kg');
    expect(pdf.norm).toContain('Seite 1 von 1');
    expect(pdf.norm).not.toContain('Page 1 of 1');
  });

  it('omits duration and note lines when they are not set', async () => {
    const training = makeTraining({ durationMinutes: null, note: null });
    const model = buildShareModel('2026-12-29', [training], 'en');
    const pdf = await extractPdf(await createPdfBlob(model, 'en'));
    expect(pdf.norm).not.toContain('Duration:');
    expect(pdf.norm).not.toContain('Note:');
    expect(pdf.norm).toContain('Overhead Press');
  });

  it('renders umlauts and special characters in notes and names correctly', async () => {
    const training = makeTraining({
      note: 'Größe & Technik: zügig – Übung #1, ÄÖÜäöüß',
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's1', reps: 10, weightKg: 20 }],
        },
        {
          id: 'ex-2',
          catalogId: 'removed-exercise',
          names: { en: 'Legacy Press', de: 'Alt-Drücken' },
          sets: [{ id: 's2', reps: 5, weightKg: 20 }],
        },
      ],
    });
    const model = buildShareModel('2026-12-29', [training], 'de');
    const pdf = await extractPdf(await createPdfBlob(model, 'de'));

    expect(pdf.norm).toContain('Notiz: Größe & Technik: zügig – Übung #1, ÄÖÜäöüß');
    expect(pdf.norm).toContain('Schulterdrücken');
    expect(pdf.norm).toContain('Alt-Drücken');
  });

  it('paginates large days across multiple pages without losing trainings', async () => {
    const longNote = 'Abschnitt '.repeat(90).trim();
    const trainings: Training[] = Array.from({ length: 30 }, (_, index) =>
      makeTraining({
        id: `t-${index}`,
        date: '2026-12-29',
        createdAt: new Date(Date.UTC(2026, 11, 29, 10, 0, index)).toISOString(),
        note: longNote,
        exercises: [
          {
            id: `ex-${index}`,
            catalogId: 'overhead-press',
            names: { en: 'Overhead Press', de: 'Schulterdrücken' },
            sets: [
              { id: `s1-${index}`, reps: 10, weightKg: 20 },
              { id: `s2-${index}`, reps: 8, weightKg: 22.5 },
            ],
          },
        ],
      }),
    );
    const model = buildShareModel('2026-12-29', trainings, 'en');
    const pdf = await extractPdf(await createPdfBlob(model, 'en'));

    expect(pdf.total).toBeGreaterThan(1);
    const headingMatches = pdf.norm.match(/Training \d+/g) ?? [];
    expect(headingMatches).toHaveLength(30);
    for (let n = 1; n <= 30; n += 1) {
      expect(headingMatches).toContain(`Training ${n}`);
    }
    expect(pdf.norm).toContain('30 trainings · 60 sets · 540 reps · 11400 kg');
    expect(pdf.norm).toContain(`Page 1 of ${pdf.total}`);
    expect(pdf.norm).toContain(`Page ${pdf.total} of ${pdf.total}`);
  });
});
