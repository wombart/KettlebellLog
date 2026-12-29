import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { formatDate } from '../src/i18n/format';
import { todayLocalIso } from '../src/domain/date';
import {
  addExercise,
  createOverheadPressTraining,
  fillSet,
  gotoApp,
  pngDimensions,
} from './helpers';

test.describe('happy path', () => {
  test('creates, edits and deletes a training and downloads SharePic and JSON', async ({
    page,
  }) => {
    const today = todayLocalIso();
    await gotoApp(page);

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'New training' })).toBeVisible();

    await createOverheadPressTraining(page, {
      duration: '45',
      note: 'Session',
      sets: [
        ['15', '24'],
        ['12', '24'],
      ],
    });

    // Form is cleared after saving.
    await expect(page.getByLabel('Note')).toHaveValue('');
    await expect(page.getByText('No exercises added yet.')).toBeVisible();

    // History shows the saved training with totals.
    await page.getByRole('button', { name: 'History' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: formatDate(today, 'en') }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Training 1' })).toBeVisible();
    await expect(page.getByText('Overhead Press')).toBeVisible();
    await expect(page.getByText('15 × 24 kg')).toBeVisible();
    await expect(page.getByText('12 × 24 kg')).toBeVisible();
    await expect(page.getByText('2 sets · 27 reps · 648 kg', { exact: true })).toBeVisible();
    await expect(page.getByText(/1 training · 2 sets · 27 reps · 648 kg/)).toBeVisible();

    // Edit the first set and check recalculated totals.
    await page.getByRole('button', { name: /Edit training 1 from/ }).click();
    await expect(page.getByRole('heading', { name: 'Edit training' })).toBeVisible();
    await expect(page.getByLabel('Note')).toHaveValue('Session');
    await expect(page.getByLabel('Duration (minutes)')).toHaveValue('45');
    await fillSet(page, 0, '10', '24');
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByRole('status')).toHaveText('Training updated.');
    await expect(page.getByRole('heading', { name: 'Training 1' })).toBeVisible();
    await expect(page.getByText('10 × 24 kg')).toBeVisible();
    await expect(page.getByText('2 sets · 22 reps · 528 kg', { exact: true })).toBeVisible();

    // Share tab: preview renders in the real canvas and updates after edits.
    await page.getByRole('button', { name: 'Share' }).click();
    const preview = page.getByRole('img', { name: `SharePic for ${formatDate(today, 'en')}` });
    await expect(preview).toBeVisible();
    const naturalWidth = await preview.evaluate(
      (img) => (img as HTMLImageElement).naturalWidth,
    );
    expect(naturalWidth).toBe(1080);

    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save image' }).click(),
    ]);
    expect(pngDownload.suggestedFilename()).toBe(`kettlebell-log-${today}.png`);
    const pngBuffer = await readFile(await pngDownload.path());
    const dimensions = pngDimensions(pngBuffer);
    expect(dimensions.width).toBe(1080);
    expect(dimensions.height).toBeGreaterThan(800);
    expect(dimensions.height).toBeLessThanOrEqual(16000);

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download JSON' }).click(),
    ]);
    expect(jsonDownload.suggestedFilename()).toBe(`kettlebell-log-${today}.json`);
    const exported = JSON.parse(await readFile(await jsonDownload.path(), 'utf-8'));
    expect(exported.version).toBe(1);
    expect(exported.date).toBe(today);
    expect(exported.totals).toEqual({ trainings: 1, sets: 2, reps: 22, volumeKg: 528 });
    expect(exported.trainings[0].durationMinutes).toBe(45);
    expect(exported.trainings[0].note).toBe('Session');
    expect(exported.trainings[0].exercises[0]).toEqual({
      name: 'Overhead Press',
      sets: [
        { reps: 10, weightKg: 24 },
        { reps: 12, weightKg: 24 },
      ],
    });
    expect(JSON.stringify(exported)).not.toContain('catalogId');

    // Delete with confirmation.
    await page.getByRole('button', { name: 'History' }).click();
    await page.getByRole('button', { name: /Delete training 1 from/ }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Delete training?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete training' }).click();
    await expect(page.getByText('No trainings yet')).toBeVisible();
    await expect(page.getByRole('alertdialog')).toBeHidden();
  });
});

test.describe('language flow', () => {
  test.use({ locale: 'de-DE' });

  test('starts in English, switches without reload, persists and localizes exports', async ({
    page,
  }) => {
    const today = todayLocalIso();
    await gotoApp(page);

    // First start is English although the browser locale is German.
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'New training' })).toBeVisible();
    for (const tab of ['Log', 'History', 'Share']) {
      await expect(page.getByRole('button', { name: tab, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Neues Training' })).toHaveCount(0);

    // Start filling the form in English.
    await page.getByLabel('Note').fill('Hallo');
    await page.getByLabel('Duration (minutes)').fill('45');
    await addExercise(page, 'press', 'Overhead Press');
    await fillSet(page, 0, '15', '24');
    await page.evaluate(() => {
      (window as unknown as { __noReload?: boolean }).__noReload = true;
    });

    // Switch to German mid-form.
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { name: 'Neues Training' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Erfassen' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Historie' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Teilen' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 4, name: 'Schulterdrücken' })).toBeVisible();
    await expect(page.getByLabel('Notiz')).toHaveValue('Hallo');
    await expect(page.getByLabel('Dauer (Minuten)')).toHaveValue('45');
    await expect(page.getByLabel('Wiederholungen')).toHaveValue('15');
    await expect(page.getByLabel('Gewicht (kg)')).toHaveValue('24');
    const noReload = await page.evaluate(
      () => (window as unknown as { __noReload?: boolean }).__noReload,
    );
    expect(noReload).toBe(true);

    // Save in German.
    await page.getByRole('button', { name: 'Training speichern' }).click();
    await expect(page.getByRole('status')).toHaveText('Training gespeichert.');

    // Language persists across reload.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { name: 'Neues Training' })).toBeVisible();

    // History in German.
    await page.getByRole('button', { name: 'Historie' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: formatDate(today, 'de') }),
    ).toBeVisible();
    await expect(page.getByText('Schulterdrücken')).toBeVisible();
    await expect(page.getByText('15 × 24 kg')).toBeVisible();
    await expect(
      page.getByText('1 Satz · 15 Wiederholungen · 360 kg', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/1 Training · 1 Satz · 15 Wiederholungen · 360 kg/)).toBeVisible();

    // Share tab in German: preview regenerates and JSON uses German names.
    await page.getByRole('button', { name: 'Teilen' }).click();
    const germanPreview = page.getByRole('img', {
      name: `SharePic für ${formatDate(today, 'de')}`,
    });
    await expect(germanPreview).toBeVisible();
    expect(
      await germanPreview.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBe(1080);

    const [germanJson] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'JSON herunterladen' }).click(),
    ]);
    expect(germanJson.suggestedFilename()).toBe(`kettlebell-log-${today}.json`);
    const germanData = JSON.parse(await readFile(await germanJson.path(), 'utf-8'));
    expect(germanData.trainings[0].exercises[0].name).toBe('Schulterdrücken');
    expect(germanData.trainings[0].totals).toEqual({ sets: 1, reps: 15, volumeKg: 360 });
    expect(germanData.totals).toEqual({ trainings: 1, sets: 1, reps: 15, volumeKg: 360 });

    // Switch back to English: preview and JSON switch back without reload.
    await page.evaluate(() => {
      (window as unknown as { __noReload2?: boolean }).__noReload2 = true;
    });
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const englishPreview = page.getByRole('img', {
      name: `SharePic for ${formatDate(today, 'en')}`,
    });
    await expect(englishPreview).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as unknown as { __noReload2?: boolean }).__noReload2,
      ),
    ).toBe(true);

    const [englishJson] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download JSON' }).click(),
    ]);
    expect(englishJson.suggestedFilename()).toBe(`kettlebell-log-${today}.json`);
    const englishData = JSON.parse(await readFile(await englishJson.path(), 'utf-8'));
    expect(englishData.trainings[0].exercises[0].name).toBe('Overhead Press');
    expect(englishData.totals).toEqual(germanData.totals);
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('has no horizontal overflow, 44px touch targets and correct formats in both languages', async ({
    page,
  }) => {
    await gotoApp(page);
    await page.getByLabel('Date').fill('2026-12-29');
    await page.getByLabel('Duration (minutes)').fill('30');
    await addExercise(page, 'press', 'Overhead Press');
    await fillSet(page, 0, '1', '12,5');
    await page.getByRole('button', { name: 'Save training' }).click();
    await expect(page.getByRole('status')).toHaveText('Training saved.');

    async function expectNoOverflowAndTouchTargets() {
      const metrics = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'))
          .map((button) => {
            const rect = button.getBoundingClientRect();
            return { text: button.textContent?.trim() ?? '', width: rect.width, height: rect.height };
          })
          .filter((entry) => entry.width > 0 && entry.height > 0);
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          buttons,
        };
      });
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      for (const button of metrics.buttons) {
        expect(button.width, `button width: ${button.text}`).toBeGreaterThanOrEqual(44);
        expect(button.height, `button height: ${button.text}`).toBeGreaterThanOrEqual(44);
      }
    }

    await expectNoOverflowAndTouchTargets();
    await page.getByRole('button', { name: 'Add exercise' }).click();
    await expect(page.getByRole('dialog', { name: 'Select exercise' })).toBeVisible();
    await expectNoOverflowAndTouchTargets();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('29 Dec 2026').first()).toBeVisible();
    await expect(page.getByText('1 × 12.5 kg')).toBeVisible();
    await expectNoOverflowAndTouchTargets();

    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.getByText('29.12.2026').first()).toBeVisible();
    await expect(page.getByText('1 × 12,5 kg')).toBeVisible();
    await expect(page.getByText('Schulterdrücken')).toBeVisible();
    await expectNoOverflowAndTouchTargets();

    await page.getByRole('button', { name: 'Teilen' }).click();
    await expect(page.getByRole('img', { name: 'SharePic für 29.12.2026' })).toBeVisible();
    await expectNoOverflowAndTouchTargets();
  });
});
