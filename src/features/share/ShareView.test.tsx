import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShareView } from './ShareView';
import { renderSharePic } from './renderSharePic';
import { createPdfBlob } from './exportPdf';
import { I18nProvider } from '../../i18n/i18n';
import { formatDate } from '../../i18n/format';
import { todayLocalIso } from '../../domain/date';
import type { Training } from '../../domain/types';
import { LanguageProbe, makeTraining, setNavigatorShare } from '../../test/helpers';

vi.mock('./renderSharePic', () => ({
  renderSharePic: vi.fn(async () => new Blob(['fake-png-bytes'], { type: 'image/png' })),
}));

vi.mock('./exportPdf', () => ({
  createPdfBlob: vi.fn(
    async () => new Blob(['%PDF-1.4 fake'], { type: 'application/pdf' }),
  ),
}));

const mockedRender = vi.mocked(renderSharePic);
const mockedPdf = vi.mocked(createPdfBlob);

function renderShareView(trainings: Training[]) {
  return render(
    <I18nProvider>
      <LanguageProbe />
      <ShareView trainings={trainings} />
    </I18nProvider>,
  );
}

function captureDownloads(): string[] {
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
  return downloads;
}

beforeEach(() => {
  mockedRender.mockClear();
  mockedPdf.mockClear();
});

describe('ShareView', () => {
  it('renders a preview for today with localized alt text and download actions', async () => {
    const today = todayLocalIso();
    renderShareView([makeTraining({ date: today })]);

    const img = await screen.findByRole('img', {
      name: `SharePic for ${formatDate(today, 'en')}`,
    });
    expect(img).toHaveAttribute('src', 'blob:test-url');
    expect(mockedRender).toHaveBeenCalledTimes(1);
    const [model, lang] = mockedRender.mock.calls[0];
    expect(lang).toBe('en');
    expect(model.date).toBe(today);
    expect(model.trainings[0].exercises[0].name).toBe('Overhead Press');

    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download JSON' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'PDF report' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download PDF' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share image' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Share JSON' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Share PDF' })).toBeNull();
    expect(
      screen.getByText(
        'Sharing files is not available in this browser. Download the PDF file instead.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Sharing files is not available in this browser. Save the image instead.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Sharing files is not available in this browser. Download the JSON file instead.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Your data is stored only on this device. Export JSON regularly to keep a backup.',
      ),
    ).toBeInTheDocument();
  });

  it('shows a localized hint and no actions for a day without trainings', async () => {
    const user = userEvent.setup();
    renderShareView([makeTraining({ date: '2020-01-01' })]);

    expect(screen.getByText('No trainings on this day.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save image' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download JSON' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download PDF' })).toBeNull();
    expect(mockedRender).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'probe-de' }));
    expect(screen.getByText('Für diesen Tag sind keine Trainings vorhanden.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bild speichern' })).toBeNull();
  });

  it('regenerates the preview and labels immediately on language switch', async () => {
    const user = userEvent.setup();
    const today = todayLocalIso();
    renderShareView([makeTraining({ date: today })]);
    await screen.findByRole('img', { name: `SharePic for ${formatDate(today, 'en')}` });

    await user.click(screen.getByRole('button', { name: 'probe-de' }));
    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));
    const [model, lang] = mockedRender.mock.calls[1];
    expect(lang).toBe('de');
    expect(model.trainings[0].exercises[0].name).toBe('Schulterdrücken');
    await screen.findByRole('img', { name: `SharePic für ${formatDate(today, 'de')}` });

    expect(screen.getByRole('heading', { name: 'Teilen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bild speichern' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'JSON herunterladen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'PDF-Bericht' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PDF herunterladen' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'PDF teilen' })).toBeNull();
    expect(
      screen.getByText(
        'Das Teilen von Dateien ist in diesem Browser nicht verfügbar. Lade stattdessen die PDF-Datei herunter.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Das Teilen von Dateien ist in diesem Browser nicht verfügbar. Speichere stattdessen das Bild.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Das Teilen von Dateien ist in diesem Browser nicht verfügbar. Lade stattdessen die JSON-Datei herunter.',
      ),
    ).toBeInTheDocument();
  });

  it('regenerates the preview when the selected day changes', async () => {
    const today = todayLocalIso();
    const otherDate = today === '2026-01-15' ? '2026-01-16' : '2026-01-15';
    renderShareView([
      makeTraining({ date: today }),
      makeTraining({
        id: 'other',
        date: otherDate,
        exercises: [
          {
            id: 'ex-other',
            catalogId: 'goblet-squat',
            names: { en: 'Goblet Squat', de: 'Goblet Squat' },
            sets: [{ id: 's', reps: 10, weightKg: 24 }],
          },
        ],
      }),
    ]);
    await screen.findByRole('img', { name: `SharePic for ${formatDate(today, 'en')}` });

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: otherDate } });
    await screen.findByRole('img', {
      name: `SharePic for ${formatDate(otherDate, 'en')}`,
    });
    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));
    const [model] = mockedRender.mock.calls[1];
    expect(model.date).toBe(otherDate);
    expect(model.trainings[0].exercises[0].name).toBe('Goblet Squat');

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2020-01-01' } });
    expect(await screen.findByText('No trainings on this day.')).toBeInTheDocument();
  });

  it('regenerates the preview when training data changes', async () => {
    const today = todayLocalIso();
    const { rerender } = renderShareView([makeTraining({ date: today })]);
    await screen.findByRole('img');

    const updated = makeTraining({ date: today });
    updated.exercises[0].sets[0].reps = 10;
    rerender(
      <I18nProvider>
        <LanguageProbe />
        <ShareView trainings={[updated]} />
      </I18nProvider>,
    );

    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));
    const [model] = mockedRender.mock.calls[1];
    expect(model.trainings[0].exercises[0].sets[0]).toEqual({ reps: 10, weightKg: 24 });
    expect(model.trainings[0].totals).toEqual({ sets: 2, reps: 22, volumeKg: 528 });
  });

  it('saves the preview as a PNG file with the ISO date in its name', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview');
    renderShareView([makeTraining({ date: today })]);

    const img = await screen.findByRole('img', { name: `SharePic for ${formatDate(today, 'en')}` });
    expect(img).toHaveAttribute('src', 'blob:mock-preview');
    await user.click(screen.getByRole('button', { name: 'Save image' }));

    expect(downloads).toEqual([`kettlebell-log-${today}.png`]);
    const blob = createSpy.mock.calls[createSpy.mock.calls.length - 1][0] as Blob;
    expect(blob.type).toBe('image/png');
  });

  it('shares PNG and JSON files with correct names and MIME types when Web Share is supported', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const share = vi.fn(async (_data?: ShareData) => undefined);
    const restore = setNavigatorShare(() => true, share);
    try {
      renderShareView([makeTraining({ date: today })]);
      await screen.findByRole('img');

      const shareImage = await screen.findByRole('button', { name: 'Share image' });
      expect(screen.getByRole('button', { name: 'Share JSON' })).toBeInTheDocument();
      await user.click(shareImage);
      await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
      const pngCall = share.mock.calls[0][0]!;
      expect(pngCall.title).toBe('SharePic');
      expect(pngCall.files?.[0].name).toBe(`kettlebell-log-${today}.png`);
      expect(pngCall.files?.[0].type).toBe('image/png');

      await user.click(screen.getByRole('button', { name: 'Share JSON' }));
      await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
      const jsonCall = share.mock.calls[1][0]!;
      expect(jsonCall.title).toBe('JSON export');
      expect(jsonCall.files?.[0].name).toBe(`kettlebell-log-${today}.json`);
      expect(jsonCall.files?.[0].type).toBe('application/json');

      await user.click(screen.getByRole('button', { name: 'Share PDF' }));
      await waitFor(() => expect(share).toHaveBeenCalledTimes(3));
      const pdfCall = share.mock.calls[2][0]!;
      expect(pdfCall.title).toBe('PDF report');
      expect(pdfCall.files?.[0].name).toBe(`kettlebell-log-${today}.pdf`);
      expect(pdfCall.files?.[0].type).toBe('application/pdf');
    } finally {
      restore();
    }
  });

  it('downloads the PDF report with the ISO date in its name and current language', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    renderShareView([makeTraining({ date: today })]);
    await screen.findByRole('img');

    await user.click(screen.getByRole('button', { name: 'Download PDF' }));
    await waitFor(() => expect(downloads).toEqual([`kettlebell-log-${today}.pdf`]));

    expect(mockedPdf).toHaveBeenCalledTimes(1);
    const [model, lang] = mockedPdf.mock.calls[0];
    expect(lang).toBe('en');
    expect(model.date).toBe(today);
    expect(model.trainings[0].exercises[0].name).toBe('Overhead Press');
    const blobs = createSpy.mock.calls.map((call) => call[0] as Blob);
    expect(blobs[blobs.length - 1].type).toBe('application/pdf');

    await user.click(screen.getByRole('button', { name: 'probe-de' }));
    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));
    await screen.findByRole('img', { name: `SharePic für ${formatDate(today, 'de')}` });
    await user.click(screen.getByRole('button', { name: 'PDF herunterladen' }));
    await waitFor(() =>
      expect(downloads).toEqual([
        `kettlebell-log-${today}.pdf`,
        `kettlebell-log-${today}.pdf`,
      ]),
    );
    const [secondModel, secondLang] = mockedPdf.mock.calls[1];
    expect(secondLang).toBe('de');
    expect(secondModel.trainings[0].exercises[0].name).toBe('Schulterdrücken');
  });

  it('keeps the view usable when sharing the PDF is aborted', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const share = vi.fn(async (_data?: ShareData) => {
      throw new DOMException('Aborted', 'AbortError');
    });
    const restore = setNavigatorShare(() => true, share);
    try {
      renderShareView([makeTraining({ date: today })]);
      await screen.findByRole('img');
      await user.click(await screen.findByRole('button', { name: 'Share PDF' }));
      await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByRole('button', { name: 'Download PDF' })).toBeInTheDocument();
      expect(downloads).toEqual([]);
    } finally {
      restore();
    }
  });

  it('stays usable without errors when the share dialog is aborted', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const share = vi.fn(async () => {
      throw new DOMException('Aborted', 'AbortError');
    });
    const restore = setNavigatorShare(() => true, share);
    try {
      renderShareView([makeTraining({ date: today })]);
      await screen.findByRole('img');
      await user.click(await screen.findByRole('button', { name: 'Share image' }));
      await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByRole('img', { name: `SharePic for ${formatDate(today, 'en')}` })).toBeInTheDocument();
      expect(downloads).toEqual([]);
    } finally {
      restore();
    }
  });

  it('downloads JSON with localized exercise names for the active language', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    renderShareView([makeTraining({ date: today })]);
    await screen.findByRole('img');

    await user.click(screen.getByRole('button', { name: 'probe-de' }));
    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));
    await screen.findByRole('img', { name: `SharePic für ${formatDate(today, 'de')}` });

    await user.click(screen.getByRole('button', { name: 'JSON herunterladen' }));
    await waitFor(() => expect(downloads).toEqual([`kettlebell-log-${today}.json`]));

    const blobs = createSpy.mock.calls.map((call) => call[0] as Blob);
    const jsonBlob = blobs[blobs.length - 1];
    expect(jsonBlob.type).toBe('application/json');
    const parsed = JSON.parse(await jsonBlob.text());
    expect(parsed.version).toBe(1);
    expect(parsed.date).toBe(today);
    expect(parsed.trainings[0].exercises[0].name).toBe('Schulterdrücken');
    expect(parsed.totals).toEqual({ trainings: 1, sets: 2, reps: 27, volumeKg: 648 });
    expect(parsed.trainings[0].catalogId).toBeUndefined();
  });

  it('exports current data after a training changes', async () => {
    const today = todayLocalIso();
    const user = userEvent.setup();
    const downloads = captureDownloads();
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const { rerender } = renderShareView([makeTraining({ date: today })]);
    await screen.findByRole('img');

    const updated = makeTraining({ date: today });
    updated.exercises[0].sets[0].reps = 10;
    rerender(
      <I18nProvider>
        <LanguageProbe />
        <ShareView trainings={[updated]} />
      </I18nProvider>,
    );
    await waitFor(() => expect(mockedRender).toHaveBeenCalledTimes(2));

    await user.click(screen.getByRole('button', { name: 'Download JSON' }));
    await waitFor(() => expect(downloads).toEqual([`kettlebell-log-${today}.json`]));
    const blobs = createSpy.mock.calls.map((call) => call[0] as Blob);
    const parsed = JSON.parse(await blobs[blobs.length - 1].text());
    expect(parsed.trainings[0].exercises[0].sets[0].reps).toBe(10);
    expect(parsed.totals).toEqual({ trainings: 1, sets: 2, reps: 22, volumeKg: 528 });
  });
});
