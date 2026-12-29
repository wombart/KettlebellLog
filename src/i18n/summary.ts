import type { DayTotals, TrainingTotals } from '../domain/totals';
import { formatVolume } from './format';
import { translate, translatePlural } from './i18n';
import type { Language } from './types';

export function trainingCountText(lang: Language, count: number): string {
  return translatePlural(lang, count, {
    one: translate(lang, 'unit.training.one'),
    other: translate(lang, 'unit.training.other'),
  });
}

export function setsCountText(lang: Language, count: number): string {
  return translatePlural(lang, count, {
    one: translate(lang, 'unit.set.one'),
    other: translate(lang, 'unit.set.other'),
  });
}

export function repsCountText(lang: Language, count: number): string {
  return translatePlural(lang, count, {
    one: translate(lang, 'unit.rep.one'),
    other: translate(lang, 'unit.rep.other'),
  });
}

export function formatTrainingSummary(lang: Language, totals: TrainingTotals): string {
  return [
    setsCountText(lang, totals.sets),
    repsCountText(lang, totals.reps),
    formatVolume(totals.volumeKg, lang),
  ].join(' · ');
}

export function formatDaySummary(lang: Language, totals: DayTotals): string {
  return [trainingCountText(lang, totals.trainings), formatTrainingSummary(lang, totals)].join(
    ' · ',
  );
}
