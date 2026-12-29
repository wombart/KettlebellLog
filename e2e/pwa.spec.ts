import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { todayLocalIso } from '../src/domain/date';
import { addExercise, fillSet, gotoApp, pngDimensions } from './helpers';

test('serves a complete manifest and icons and registers a service worker', async ({
  page,
  request,
}) => {
  await gotoApp(page);

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBe('/KettlebellLog/manifest.webmanifest');

  const manifestResponse = await request.get('/KettlebellLog/manifest.webmanifest');
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({
    name: 'Kettlebell Log',
    short_name: 'Kettlebell',
    display: 'standalone',
    start_url: '/KettlebellLog/',
    scope: '/KettlebellLog/',
    lang: 'en',
  });
  expect(manifest.theme_color).toBeTruthy();
  expect(manifest.background_color).toBeTruthy();

  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(
    manifest.icons.some((icon: { purpose?: string }) => icon.purpose === 'maskable'),
  ).toBe(true);

  for (const icon of manifest.icons as { src: string; sizes: string }[]) {
    const response = await request.get(`/KettlebellLog/${icon.src}`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/png');
    const body = await response.body();
    expect(body.readUInt32BE(16)).toBe(Number(icon.sizes.split('x')[0]));
    expect(body.readUInt32BE(20)).toBe(Number(icon.sizes.split('x')[1]));
  }

  const sw = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return { active: Boolean(registration.active), scope: registration.scope };
  });
  expect(sw.active).toBe(true);
  expect(sw.scope).toContain('/KettlebellLog/');
});

test('works fully offline after first load, including picker, SharePic, JSON and language switch', async ({
  page,
  context,
}) => {
  const today = todayLocalIso();
  await gotoApp(page);

  // Wait for the service worker and ensure the page is controlled by it.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
  expect(controlled).toBe(true);

  const requests: string[] = [];
  page.on('request', (req) => {
    requests.push(req.url());
  });

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.getByRole('heading', { name: 'New training' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kettlebell Log' })).toBeVisible();

    // Create a training offline via the picker.
    await addExercise(page, 'press', 'Overhead Press');
    await fillSet(page, 0, '10', '20');
    await page.getByRole('button', { name: 'Save training' }).click();
    await expect(page.getByRole('status')).toHaveText('Training saved.');

    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Overhead Press')).toBeVisible();
    await expect(page.getByText('10 × 20 kg')).toBeVisible();

    // SharePic preview and PNG download offline.
    await page.getByRole('button', { name: 'Share' }).click();
    const preview = page.getByRole('img', { name: /SharePic for/ });
    await expect(preview).toBeVisible();
    expect(
      await preview.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBe(1080);

    const [png] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save image' }).click(),
    ]);
    expect(png.suggestedFilename()).toBe(`kettlebell-log-${today}.png`);
    const pngBuffer = await readFile(await png.path());
    expect(pngDimensions(pngBuffer).width).toBe(1080);

    const [json] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download JSON' }).click(),
    ]);
    const jsonData = JSON.parse(await readFile(await json.path(), 'utf-8'));
    expect(jsonData.trainings[0].exercises[0].name).toBe('Overhead Press');
    expect(jsonData.totals).toEqual({ trainings: 1, sets: 1, reps: 10, volumeKg: 200 });

    // PDF report works offline too (lazy jsPDF chunk is precached).
    const [pdf] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(pdf.suggestedFilename()).toBe(`kettlebell-log-${today}.pdf`);
    const pdfBuffer = await readFile(await pdf.path());
    expect(pdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');

    // Switch language offline and export again.
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.getByRole('heading', { name: 'Teilen' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bild speichern' })).toBeVisible();
    await expect(page.getByRole('img', { name: /SharePic für/ })).toBeVisible();
    const [germanJson] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'JSON herunterladen' }).click(),
    ]);
    const germanData = JSON.parse(await readFile(await germanJson.path(), 'utf-8'));
    expect(germanData.trainings[0].exercises[0].name).toBe('Schulterdrücken');
    expect(germanData.totals).toEqual(jsonData.totals);
  } finally {
    await context.setOffline(false);
  }

  const foreignRequests = requests.filter((url) => {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return false;
    }
    return new URL(url).origin !== new URL(page.url()).origin;
  });
  expect(foreignRequests).toEqual([]);
});
