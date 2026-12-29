import type { ShareModel } from '../../domain/shareModel';
import { formatDate, formatWeight } from '../../i18n/format';
import { translate } from '../../i18n/i18n';
import { formatDaySummary, formatTrainingSummary } from '../../i18n/summary';
import type { Language } from '../../i18n/types';

export const SHARE_PIC_WIDTH = 1080;
export const SHARE_PIC_MAX_DIMENSION = 16000;
export const SHARE_PIC_MAX_AREA = 16_000_000;

const PAGE_PAD = 56;
const CARD_X = PAGE_PAD;
const CARD_WIDTH = SHARE_PIC_WIDTH - PAGE_PAD * 2;
const CARD_PAD = 40;
const INNER_X = CARD_X + CARD_PAD;
const INNER_WIDTH = CARD_WIDTH - CARD_PAD * 2;
const CARD_RADIUS = 28;
const CARD_GAP = 24;

const FONT_FAMILY = '"Inter Variable", "Inter", system-ui, sans-serif';

export const SHARE_PIC_COLORS = {
  background: '#0f172a',
  card: '#1e293b',
  accent: '#f59e0b',
  text: '#f8fafc',
  muted: '#cbd5e1',
  divider: '#334155',
} as const;

const fonts = {
  title: `800 60px ${FONT_FAMILY}`,
  date: `600 36px ${FONT_FAMILY}`,
  trainingTitle: `800 34px ${FONT_FAMILY}`,
  duration: `600 28px ${FONT_FAMILY}`,
  note: `400 27px ${FONT_FAMILY}`,
  exerciseName: `700 30px ${FONT_FAMILY}`,
  setLine: `500 26px ${FONT_FAMILY}`,
  totals: `600 27px ${FONT_FAMILY}`,
  daySummaryTitle: `800 32px ${FONT_FAMILY}`,
  daySummaryText: `600 28px ${FONT_FAMILY}`,
};

export interface TextMeasurer {
  measureText(text: string, font: string): number;
}

export interface TextCommand {
  type: 'text';
  text: string;
  x: number;
  y: number;
  font: string;
  color: string;
  align: 'left' | 'right' | 'center';
}

export interface RectCommand {
  type: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  radius?: number;
}

export type DrawCommand = TextCommand | RectCommand;

export interface SharePicLayout {
  logicalWidth: number;
  logicalHeight: number;
  width: number;
  height: number;
  scale: number;
  background: string;
  commands: DrawCommand[];
  texts: string[];
}

export function wrapText(
  text: string,
  font: string,
  maxWidth: number,
  measure: TextMeasurer,
): string[] {
  const lines: string[] = [];

  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter((word) => word.length > 0);
    if (words.length === 0) {
      lines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure.measureText(candidate, font) <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
      }

      if (measure.measureText(word, font) <= maxWidth) {
        current = word;
        continue;
      }

      let chunk = '';
      for (const char of word) {
        const next = chunk + char;
        if (chunk && measure.measureText(next, font) > maxWidth) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk = next;
        }
      }
      current = chunk;
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export function buildSharePicLayout(
  model: ShareModel,
  lang: Language,
  measure: TextMeasurer,
): SharePicLayout {
  const commands: DrawCommand[] = [];
  const texts: string[] = [];

  const addText = (
    text: string,
    x: number,
    top: number,
    font: string,
    color: string,
    align: TextCommand['align'] = 'left',
  ): void => {
    commands.push({ type: 'text', text, x, y: top, font, color, align });
    texts.push(text);
  };

  const addWrapped = (
    text: string,
    x: number,
    top: number,
    maxWidth: number,
    font: string,
    color: string,
    lineHeight: number,
  ): number => {
    let cursor = top;
    for (const line of wrapText(text, font, maxWidth, measure)) {
      if (line !== '') {
        addText(line, x, cursor, font, color);
      }
      cursor += lineHeight;
    }
    return cursor;
  };

  const addCard = (startIndex: number, top: number, contentBottom: number): number => {
    const height = contentBottom - top + CARD_PAD;
    commands.splice(startIndex, 0, {
      type: 'rect',
      x: CARD_X,
      y: top,
      width: CARD_WIDTH,
      height,
      color: SHARE_PIC_COLORS.card,
      radius: CARD_RADIUS,
    });
    return top + height;
  };

  let y = PAGE_PAD;

  addText(translate(lang, 'app.title'), PAGE_PAD, y, fonts.title, SHARE_PIC_COLORS.text);
  y += 78;

  addText(formatDate(model.date, lang), PAGE_PAD, y, fonts.date, SHARE_PIC_COLORS.accent);
  y += 60;

  commands.push({
    type: 'rect',
    x: PAGE_PAD,
    y,
    width: CARD_WIDTH,
    height: 4,
    color: SHARE_PIC_COLORS.divider,
    radius: 2,
  });
  y += 4 + 28;

  model.trainings.forEach((training, index) => {
    const cardTop = y;
    const cardStartIndex = commands.length;
    let cursor = cardTop + CARD_PAD;

    addText(
      translate(lang, 'sharePic.trainingHeading', { n: index + 1 }),
      INNER_X,
      cursor,
      fonts.trainingTitle,
      SHARE_PIC_COLORS.text,
    );
    if (training.durationMinutes !== null) {
      addText(
        translate(lang, 'history.duration', { minutes: training.durationMinutes }),
        INNER_X + INNER_WIDTH,
        cursor + 4,
        fonts.duration,
        SHARE_PIC_COLORS.accent,
        'right',
      );
    }
    cursor += 46;

    if (training.note) {
      const noteText = translate(lang, 'sharePic.noteLine', { note: training.note });
      cursor =
        addWrapped(
          noteText,
          INNER_X,
          cursor,
          INNER_WIDTH,
          fonts.note,
          SHARE_PIC_COLORS.muted,
          38,
        ) + 10;
    } else {
      cursor += 6;
    }

    training.exercises.forEach((exercise) => {
      cursor =
        addWrapped(
          exercise.name,
          INNER_X,
          cursor,
          INNER_WIDTH,
          fonts.exerciseName,
          SHARE_PIC_COLORS.text,
          42,
        ) + 4;

      exercise.sets.forEach((set, setIndex) => {
        const line = translate(lang, 'sharePic.setLine', {
          n: setIndex + 1,
          reps: set.reps,
          weight: formatWeight(set.weightKg, lang),
        });
        cursor = addWrapped(
          line,
          INNER_X + 24,
          cursor,
          INNER_WIDTH - 24,
          fonts.setLine,
          SHARE_PIC_COLORS.muted,
          36,
        );
      });

      cursor += 14;
    });

    cursor = addWrapped(
      formatTrainingSummary(lang, training.totals),
      INNER_X,
      cursor,
      INNER_WIDTH,
      fonts.totals,
      SHARE_PIC_COLORS.accent,
      38,
    );

    const cardBottom = addCard(cardStartIndex, cardTop, cursor);
    y = cardBottom + CARD_GAP;
  });

  {
    const cardTop = y;
    const cardStartIndex = commands.length;
    let cursor = cardTop + CARD_PAD;

    addText(
      translate(lang, 'sharePic.daySummary'),
      INNER_X,
      cursor,
      fonts.daySummaryTitle,
      SHARE_PIC_COLORS.accent,
    );
    cursor += 48;

    cursor = addWrapped(
      formatDaySummary(lang, model.totals),
      INNER_X,
      cursor,
      INNER_WIDTH,
      fonts.daySummaryText,
      SHARE_PIC_COLORS.text,
      40,
    );

    const cardBottom = addCard(cardStartIndex, cardTop, cursor);
    y = cardBottom;
  }

  const logicalHeight = Math.ceil(y + PAGE_PAD);
  const logicalWidth = SHARE_PIC_WIDTH;
  const scaleByHeight = (SHARE_PIC_MAX_DIMENSION - 0.01) / logicalHeight;
  const scaleByArea = Math.sqrt(
    (SHARE_PIC_MAX_AREA - 1) / (logicalWidth * logicalHeight),
  );
  const scale = Math.min(1, scaleByHeight, scaleByArea);

  return {
    logicalWidth,
    logicalHeight,
    width: Math.max(1, Math.ceil(logicalWidth * scale)),
    height: Math.max(1, Math.ceil(logicalHeight * scale)),
    scale,
    background: SHARE_PIC_COLORS.background,
    commands,
    texts,
  };
}
