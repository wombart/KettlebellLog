import { useEffect, useId, useMemo, useState } from 'react';
import { todayLocalIso } from '../../domain/date';
import { buildShareModel } from '../../domain/shareModel';
import type { Training } from '../../domain/types';
import { makeFilename } from '../../i18n/format';
import { useI18n } from '../../i18n/i18n';
import { createJsonExport } from './exportJson';
import { createPdfBlob } from './exportPdf';
import { renderSharePic } from './renderSharePic';
import { canShareFile, downloadBlob, shareFile } from './shareFile';

interface ShareViewProps {
  trainings: Training[];
}

interface PreviewState {
  url: string;
  blob: Blob;
  filename: string;
}

export function ShareView({ trainings }: ShareViewProps) {
  const { lang, t, formatDate } = useI18n();
  const [selectedDate, setSelectedDate] = useState(() => todayLocalIso());
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const dateId = useId();
  const picTitleId = useId();
  const jsonTitleId = useId();
  const pdfTitleId = useId();

  const dayTrainings = useMemo(
    () =>
      trainings
        .filter((training) => training.date === selectedDate)
        .slice()
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0)),
    [trainings, selectedDate],
  );

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setPreview(null);
    setPreviewError(false);

    if (dayTrainings.length === 0) {
      return;
    }

    const model = buildShareModel(selectedDate, dayTrainings, lang);
    renderSharePic(model, lang)
      .then((blob) => {
        if (cancelled) {
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setPreview({
          url: objectUrl,
          blob,
          filename: makeFilename(selectedDate, 'png'),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewError(true);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedDate, dayTrainings, lang]);

  const canSharePng = useMemo(() => {
    if (!preview) {
      return false;
    }
    return canShareFile(new File([preview.blob], preview.filename, { type: 'image/png' }));
  }, [preview]);

  const canShareJson = useMemo(
    () =>
      canShareFile(
        new File(['{}'], makeFilename(selectedDate, 'json'), {
          type: 'application/json',
        }),
      ),
    [selectedDate],
  );

  const canSharePdf = useMemo(
    () =>
      canShareFile(
        new File(['%PDF-1.4'], makeFilename(selectedDate, 'pdf'), {
          type: 'application/pdf',
        }),
      ),
    [selectedDate],
  );

  const handleSavePng = () => {
    if (preview) {
      downloadBlob(preview.blob, preview.filename);
    }
  };

  const handleSharePng = async () => {
    if (preview) {
      await shareFile(preview.blob, preview.filename, 'image/png', t('share.pic.title'));
    }
  };

  const handleDownloadJson = () => {
    const model = buildShareModel(selectedDate, dayTrainings, lang);
    const { blob, filename } = createJsonExport(model);
    downloadBlob(blob, filename);
  };

  const handleShareJson = async () => {
    const model = buildShareModel(selectedDate, dayTrainings, lang);
    const { blob, filename } = createJsonExport(model);
    await shareFile(blob, filename, 'application/json', t('share.json.title'));
  };

  const buildPdf = async (): Promise<{ blob: Blob; filename: string }> => {
    const model = buildShareModel(selectedDate, dayTrainings, lang);
    const blob = await createPdfBlob(model, lang);
    return { blob, filename: makeFilename(selectedDate, 'pdf') };
  };

  const handleDownloadPdf = async () => {
    setPdfError(false);
    try {
      const { blob, filename } = await buildPdf();
      downloadBlob(blob, filename);
    } catch {
      setPdfError(true);
    }
  };

  const handleSharePdf = async () => {
    setPdfError(false);
    try {
      const { blob, filename } = await buildPdf();
      await shareFile(blob, filename, 'application/pdf', t('pdf.sectionTitle'));
    } catch {
      setPdfError(true);
    }
  };

  return (
    <section className="share-view" aria-labelledby="share-heading">
      <h2 id="share-heading">{t('share.title')}</h2>

      <div className="field share-date">
        <label htmlFor={dateId}>{t('share.date')}</label>
        <input
          id={dateId}
          type="date"
          value={selectedDate}
          onChange={(event) => setSelectedDate(event.target.value)}
        />
      </div>

      {dayTrainings.length === 0 ? (
        <p className="card empty-hint">{t('share.noTrainings')}</p>
      ) : (
        <>
          <section className="card share-section" aria-labelledby={picTitleId}>
            <h3 id={picTitleId}>{t('share.pic.title')}</h3>
            {previewError && (
              <p role="alert" className="field-error">
                {t('common.error')}
              </p>
            )}
            {!preview && !previewError && (
              <p className="muted">{t('share.pic.generating')}</p>
            )}
            {preview && (
              <>
                <img
                  className="share-pic-preview"
                  src={preview.url}
                  alt={t('share.pic.previewAlt', { date: formatDate(selectedDate) })}
                />
                <div className="share-actions">
                  <button type="button" className="primary" onClick={handleSavePng}>
                    {t('share.pic.save')}
                  </button>
                  {canSharePng ? (
                    <button type="button" className="secondary" onClick={handleSharePng}>
                      {t('share.pic.share')}
                    </button>
                  ) : (
                    <p className="hint">{t('share.pic.shareUnavailable')}</p>
                  )}
                </div>
              </>
            )}
          </section>

          <section className="card share-section" aria-labelledby={jsonTitleId}>
            <h3 id={jsonTitleId}>{t('share.json.title')}</h3>
            <div className="share-actions">
              <button type="button" className="primary" onClick={handleDownloadJson}>
                {t('share.json.download')}
              </button>
              {canShareJson ? (
                <button type="button" className="secondary" onClick={handleShareJson}>
                  {t('share.json.share')}
                </button>
              ) : (
                <p className="hint">{t('share.json.shareUnavailable')}</p>
              )}
            </div>
          </section>

          <section className="card share-section" aria-labelledby={pdfTitleId}>
            <h3 id={pdfTitleId}>{t('pdf.sectionTitle')}</h3>
            {pdfError && (
              <p role="alert" className="field-error">
                {t('common.error')}
              </p>
            )}
            <div className="share-actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  void handleDownloadPdf();
                }}
              >
                {t('pdf.download')}
              </button>
              {canSharePdf ? (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    void handleSharePdf();
                  }}
                >
                  {t('pdf.share')}
                </button>
              ) : (
                <p className="hint">{t('pdf.shareUnavailable')}</p>
              )}
            </div>
          </section>

          <p className="hint">{t('share.backupHint')}</p>
        </>
      )}
    </section>
  );
}
