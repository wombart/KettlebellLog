import type { Language } from './types';

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDate(isoDate: string, lang: Language): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate;
  }
  const [year, month, day] = isoDate.split('-');
  if (lang === 'de') {
    return `${day}.${month}.${year}`;
  }
  const monthName = MONTHS_EN[Number(month) - 1] ?? month;
  return `${day} ${monthName} ${year}`;
}

export function formatNumber(value: number, lang: Language, maxFractionDigits = 2): string {
  const digits = Math.max(0, Math.trunc(maxFractionDigits));
  const rounded = Number(value.toFixed(digits));
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  let text = safe.toFixed(digits);
  if (digits > 0) {
    text = text.replace(/0+$/, '').replace(/\.$/, '');
  }
  return lang === 'de' ? text.replace('.', ',') : text;
}

export function formatWeight(kg: number, lang: Language): string {
  return `${formatNumber(kg, lang, 1)} kg`;
}

export function formatVolume(kg: number, lang: Language): string {
  return `${formatNumber(kg, lang, 2)} kg`;
}

export function formatDuration(minutes: number): string {
  return `${minutes} min`;
}

export function makeFilename(dateIso: string, extension: string): string {
  return `kettlebell-log-${dateIso}.${extension}`;
}
