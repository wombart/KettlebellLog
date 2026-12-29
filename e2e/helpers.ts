import { expect, type Page } from '@playwright/test';

export const APP_PATH = '/KettlebellLog/';

export async function gotoApp(page: Page): Promise<void> {
  await page.goto(APP_PATH);
}

export async function addExercise(
  page: Page,
  search: string,
  optionName: string,
  labels: { add?: string; search?: string; dialog?: string } = {},
): Promise<void> {
  await page.getByRole('button', { name: labels.add ?? 'Add exercise' }).click();
  const dialog = page.getByRole('dialog', { name: labels.dialog ?? 'Select exercise' });
  await dialog.getByLabel(labels.search ?? 'Search exercises').fill(search);
  await dialog.getByRole('button', { name: optionName, exact: true }).click();
  await expect(dialog).toBeHidden();
}

export async function fillSet(
  page: Page,
  index: number,
  reps: string,
  weight: string,
  labels: { reps?: string; weight?: string } = {},
): Promise<void> {
  await page.getByLabel(labels.reps ?? 'Reps').nth(index).fill(reps);
  await page.getByLabel(labels.weight ?? 'Weight (kg)').nth(index).fill(weight);
}

export async function createOverheadPressTraining(
  page: Page,
  options: { duration?: string; note?: string; sets: [string, string][] },
): Promise<void> {
  if (options.duration) {
    await page.getByLabel('Duration (minutes)').fill(options.duration);
  }
  if (options.note) {
    await page.getByLabel('Note').fill(options.note);
  }
  await addExercise(page, 'press', 'Overhead Press');
  for (let index = 0; index < options.sets.length; index += 1) {
    if (index > 0) {
      await page.getByRole('button', { name: 'Add set' }).click();
    }
    await fillSet(page, index, options.sets[index][0], options.sets[index][1]);
  }
  await page.getByRole('button', { name: 'Save training' }).click();
  await expect(page.getByRole('status')).toHaveText('Training saved.');
}

export function pngDimensions(buffer: Buffer): { width: number; height: number } {
  expect(buffer.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}
