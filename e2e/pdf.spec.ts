import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { PDFParse } from 'pdf-parse';
import { addExercise, fillSet, gotoApp } from './helpers';

async function extractPdf(path: string) {
  const buffer = Buffer.from(await readFile(path));
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return {
      buffer,
      total: result.total,
      norm: result.text.replace(/\s+/g, ' '),
    };
  } finally {
    await parser.destroy();
  }
}

test.describe('PDF export', () => {
  test.use({ locale: 'de-DE' });

  test('downloads localized PDFs, follows edits and skips empty days', async ({ page }) => {
    await gotoApp(page);

    // Create a training on a fixed date so English/German formats are deterministic.
    await page.getByLabel('Date').fill('2026-12-29');
    await page.getByLabel('Duration (minutes)').fill('45');
    await page.getByLabel('Note').fill('Größe & Technik: zügig');
    await addExercise(page, 'press', 'Overhead Press');
    await fillSet(page, 0, '15', '12.5');
    await page.getByRole('button', { name: 'Save training' }).click();
    await expect(page.getByRole('status')).toHaveText('Training saved.');

    await page.getByRole('button', { name: 'Share' }).click();
    await expect(
      page.getByRole('img', { name: 'SharePic for 29 Dec 2026' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'PDF report' })).toBeVisible();

    const [englishDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(englishDownload.suggestedFilename()).toBe('kettlebell-log-2026-12-29.pdf');
    const english = await extractPdf(await englishDownload.path());
    expect(english.buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect(english.total).toBe(1);
    expect(english.norm).toContain('29 Dec 2026');
    expect(english.norm).toContain('Training 1');
    expect(english.norm).toContain('Duration: 45 min');
    expect(english.norm).toContain('Note: Größe & Technik: zügig');
    expect(english.norm).toContain('Overhead Press');
    expect(english.norm).toContain('Set 1: 15 × 12.5 kg');
    expect(english.norm).toContain('1 set · 15 reps · 187.5 kg');
    expect(english.norm).toContain('Day summary');
    expect(english.norm).toContain('1 training · 1 set · 15 reps · 187.5 kg');
    expect(english.norm).toContain('Page 1 of 1');

    // Switch to German: new PDF uses German labels, formats and names.
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(
      page.getByRole('img', { name: 'SharePic für 29.12.2026' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'PDF-Bericht' })).toBeVisible();

    const [germanDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF herunterladen' }).click(),
    ]);
    expect(germanDownload.suggestedFilename()).toBe('kettlebell-log-2026-12-29.pdf');
    const german = await extractPdf(await germanDownload.path());
    expect(german.norm).toContain('29.12.2026');
    expect(german.norm).toContain('Dauer: 45 min');
    expect(german.norm).toContain('Notiz: Größe & Technik: zügig');
    expect(german.norm).toContain('Schulterdrücken');
    expect(german.norm).toContain('Satz 1: 15 × 12,5 kg');
    expect(german.norm).toContain('1 Satz · 15 Wiederholungen · 187,5 kg');
    expect(german.norm).toContain('Tageszusammenfassung');
    expect(german.norm).toContain('1 Training · 1 Satz · 15 Wiederholungen · 187,5 kg');
    expect(german.norm).toContain('Seite 1 von 1');

    // Edit the training and export again: the PDF contains the updated values.
    await page.getByRole('button', { name: 'Historie' }).click();
    await page.getByRole('button', { name: /Training 1 vom .* bearbeiten/ }).click();
    await page.getByLabel('Wiederholungen').fill('10');
    await page.getByRole('button', { name: 'Änderungen speichern' }).click();
    await expect(page.getByText('10 × 12,5 kg')).toBeVisible();

    await page.getByRole('button', { name: 'Teilen' }).click();
    await expect(
      page.getByRole('img', { name: 'SharePic für 29.12.2026' }),
    ).toBeVisible();
    const [editedDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF herunterladen' }).click(),
    ]);
    const edited = await extractPdf(await editedDownload.path());
    expect(edited.norm).toContain('Satz 1: 10 × 12,5 kg');
    expect(edited.norm).toContain('1 Satz · 10 Wiederholungen · 125 kg');
    expect(edited.norm).not.toContain('Satz 1: 15 × 12,5 kg');

    // A day without trainings shows a hint and offers no PDF actions.
    await page.getByLabel('Datum').fill('2020-01-01');
    await expect(
      page.getByText('Für diesen Tag sind keine Trainings vorhanden.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'PDF herunterladen' })).toHaveCount(0);
    await expect(page.getByRole('img')).toHaveCount(0);

    let unexpectedDownload = false;
    page.once('download', () => {
      unexpectedDownload = true;
    });
    await page.waitForTimeout(300);
    expect(unexpectedDownload).toBe(false);
  });
});
