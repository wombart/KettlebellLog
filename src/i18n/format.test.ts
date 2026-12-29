import { describe, expect, it } from 'vitest';
import { isValidIsoDate, todayLocalIso } from '../domain/date';
import {
  formatDate,
  formatDuration,
  formatNumber,
  formatVolume,
  formatWeight,
  makeFilename,
} from './format';

describe('formatDate', () => {
  it('formats dates in German and English', () => {
    expect(formatDate('2026-12-29', 'de')).toBe('29.12.2026');
    expect(formatDate('2026-12-29', 'en')).toBe('29 Dec 2026');
    expect(formatDate('2026-01-05', 'en')).toBe('05 Jan 2026');
    expect(formatDate('2026-01-05', 'de')).toBe('05.01.2026');
    expect(formatDate('2024-02-29', 'en')).toBe('29 Feb 2024');
    expect(formatDate('2026-08-01', 'de')).toBe('01.08.2026');
  });

  it('returns malformed input unchanged', () => {
    expect(formatDate('not-a-date', 'en')).toBe('not-a-date');
  });

  it('is independent of time zones', () => {
    const originalTz = process.env.TZ;
    try {
      for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
        process.env.TZ = tz;
        expect(formatDate('2026-12-29', 'en')).toBe('29 Dec 2026');
        expect(formatDate('2026-12-29', 'de')).toBe('29.12.2026');
      }
    } finally {
      process.env.TZ = originalTz;
    }
  });
});

describe('number and weight formatting', () => {
  it('uses a decimal point in English and a comma in German', () => {
    expect(formatNumber(12.5, 'en', 1)).toBe('12.5');
    expect(formatNumber(12.5, 'de', 1)).toBe('12,5');
    expect(formatNumber(648.75, 'de', 2)).toBe('648,75');
    expect(formatNumber(648.75, 'en', 2)).toBe('648.75');
  });

  it('trims trailing zeros and never uses thousands separators', () => {
    expect(formatNumber(24, 'en', 1)).toBe('24');
    expect(formatNumber(648, 'de', 2)).toBe('648');
    expect(formatNumber(1296, 'en', 2)).toBe('1296');
    expect(formatNumber(1296, 'de', 2)).toBe('1296');
    expect(formatNumber(0, 'de', 1)).toBe('0');
  });

  it('formats weights and volumes with units', () => {
    expect(formatWeight(12.5, 'en')).toBe('12.5 kg');
    expect(formatWeight(12.5, 'de')).toBe('12,5 kg');
    expect(formatWeight(24, 'en')).toBe('24 kg');
    expect(formatVolume(648.75, 'de')).toBe('648,75 kg');
    expect(formatVolume(648, 'en')).toBe('648 kg');
    expect(formatDuration(45)).toBe('45 min');
  });

  it('creates language-independent file names', () => {
    expect(makeFilename('2026-12-29', 'png')).toBe('kettlebell-log-2026-12-29.png');
    expect(makeFilename('2026-12-29', 'json')).toBe('kettlebell-log-2026-12-29.json');
  });
});

describe('local dates', () => {
  it('computes today from local calendar parts', () => {
    expect(todayLocalIso(new Date(2026, 11, 29, 23, 59))).toBe('2026-12-29');
    expect(todayLocalIso(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
    expect(todayLocalIso(new Date(2026, 2, 29, 12, 0))).toBe('2026-03-29');
  });

  it('validates calendar dates including leap years', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-00-10')).toBe(false);
    expect(isValidIsoDate('2026-12-32')).toBe(false);
    expect(isValidIsoDate('29.12.2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
});
