import type { jsPDF } from 'jspdf';
import type { ShareModel } from '../../domain/shareModel';
import { formatDate, formatWeight } from '../../i18n/format';
import { translate } from '../../i18n/i18n';
import { formatDaySummary, formatTrainingSummary } from '../../i18n/summary';
import type { Language } from '../../i18n/types';

const MARGIN = 18;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const HEADER_LINE_Y = 38;
const CONTENT_TOP = 46;
const CONTENT_BOTTOM = PAGE_HEIGHT - MARGIN - 4;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FOOTER_Y = PAGE_HEIGHT - 10;

const DARK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [71, 85, 105];
const FOOTER: [number, number, number] = [100, 116, 139];

function lineHeight(fontSizePt: number): number {
  return fontSizePt * 0.48;
}

interface WrappedTextOptions {
  style: 'normal' | 'bold';
  size: number;
  x?: number;
  width?: number;
  color?: [number, number, number];
}

export async function createPdfBlob(model: ShareModel, lang: Language): Promise<Blob> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc: jsPDF = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  const title = translate(lang, 'pdf.title');
  const dateText = formatDate(model.date, lang);

  const drawHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...DARK);
    doc.text(title, MARGIN, HEADER_LINE_Y - 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...MUTED);
    doc.text(dateText, PAGE_WIDTH - MARGIN, HEADER_LINE_Y - 4, { align: 'right' });

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, HEADER_LINE_Y, PAGE_WIDTH - MARGIN, HEADER_LINE_Y);
  };

  let y = CONTENT_TOP;
  drawHeader();

  const addPage = () => {
    doc.addPage();
    drawHeader();
    y = CONTENT_TOP;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > CONTENT_BOTTOM) {
      addPage();
    }
  };

  const writeWrapped = (text: string, options: WrappedTextOptions): void => {
    const x = options.x ?? MARGIN;
    const width = options.width ?? (CONTENT_WIDTH - (x - MARGIN));
    const lh = lineHeight(options.size);
    doc.setFont('helvetica', options.style);
    doc.setFontSize(options.size);
    const color = options.color ?? DARK;
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, width) as string[];
    for (const line of lines) {
      ensureSpace(lh);
      doc.setFont('helvetica', options.style);
      doc.setFontSize(options.size);
      doc.setTextColor(...color);
      doc.text(line, x, y);
      y += lh;
    }
  };

  model.trainings.forEach((training, index) => {
    const headingSize = 13;
    ensureSpace(lineHeight(headingSize) + lineHeight(10) * 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(headingSize);
    doc.setTextColor(...DARK);
    doc.text(
      translate(lang, 'sharePic.trainingHeading', { n: index + 1 }),
      MARGIN,
      y,
    );

    if (training.durationMinutes !== null) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...MUTED);
      doc.text(
        translate(lang, 'pdf.duration', { minutes: training.durationMinutes }),
        PAGE_WIDTH - MARGIN,
        y,
        { align: 'right' },
      );
    }
    y += lineHeight(headingSize) + 1;

    if (training.note) {
      writeWrapped(translate(lang, 'sharePic.noteLine', { note: training.note }), {
        style: 'normal',
        size: 10,
        color: MUTED,
      });
      y += 1.5;
    }

    training.exercises.forEach((exercise) => {
      ensureSpace(lineHeight(11) + lineHeight(10));
      writeWrapped(exercise.name, { style: 'bold', size: 11, color: DARK });

      exercise.sets.forEach((set, setIndex) => {
        writeWrapped(
          translate(lang, 'sharePic.setLine', {
            n: setIndex + 1,
            reps: set.reps,
            weight: formatWeight(set.weightKg, lang),
          }),
          {
            style: 'normal',
            size: 10,
            x: MARGIN + 4,
            color: DARK,
          },
        );
      });

      y += 1.5;
    });

    writeWrapped(formatTrainingSummary(lang, training.totals), {
      style: 'normal',
      size: 10,
      color: MUTED,
    });
    y += 2.5;

    if (index < model.trainings.length - 1) {
      ensureSpace(4.5);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
      y += 4.5;
    }
  });

  y += 2;
  ensureSpace(lineHeight(13) + lineHeight(11) * 2);
  writeWrapped(translate(lang, 'sharePic.daySummary'), {
    style: 'bold',
    size: 13,
    color: DARK,
  });
  y += 1;
  writeWrapped(formatDaySummary(lang, model.totals), {
    style: 'normal',
    size: 11,
    color: DARK,
  });

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...FOOTER);
    doc.text(
      translate(lang, 'pdf.pageFooter', { current: page, total: totalPages }),
      PAGE_WIDTH / 2,
      FOOTER_Y,
      { align: 'center' },
    );
  }

  return doc.output('blob');
}
