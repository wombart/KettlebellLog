import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { en } from './messages.en';
import { de } from './messages.de';
import {
  I18nProvider,
  LANGUAGE_STORAGE_KEY,
  readStoredLanguage,
  saveLanguage,
  translate,
  translatePlural,
  useI18n,
} from './i18n';
import { formatDaySummary, formatTrainingSummary } from './summary';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  clear(): void {
    this.data.clear();
  }

  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function Probe() {
  const { lang, setLang, t, tp } = useI18n();
  return (
    <div>
      <p data-testid="lang">{lang}</p>
      <p data-testid="title">{t('form.title.new')}</p>
      <p data-testid="plural">{tp(2, { one: t('unit.set.one'), other: t('unit.set.other') })}</p>
      <button type="button" onClick={() => setLang('de')}>
        switch-de
      </button>
      <button type="button" onClick={() => setLang('en')}>
        switch-en
      </button>
    </div>
  );
}

describe('i18n dictionaries', () => {
  it('has identical keys in English and German with non-empty values', () => {
    const enKeys = Object.keys(en).sort();
    const deKeys = Object.keys(de).sort();
    expect(deKeys).toEqual(enKeys);
    for (const key of enKeys) {
      expect(en[key as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect((de as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
    }
  });

  it('interpolates parameters and keeps unknown placeholders intact', () => {
    expect(translate('en', 'history.duration', { minutes: 45 })).toBe('45 min');
    expect(
      translate('en', 'share.pic.previewAlt', { date: '29 Dec 2026' }),
    ).toBe('SharePic for 29 Dec 2026');
    expect(translate('de', 'share.pic.previewAlt', { date: '29.12.2026' })).toBe(
      'SharePic für 29.12.2026',
    );
    expect(translate('en', 'share.pic.previewAlt')).toBe('SharePic for {date}');
  });

  it('falls back to English when a German translation is missing', () => {
    const table = de as Record<string, string>;
    const original = table['app.tagline'];
    try {
      delete table['app.tagline'];
      expect(translate('de', 'app.tagline')).toBe(en['app.tagline']);
    } finally {
      table['app.tagline'] = original;
    }
  });

  it('selects singular and plural forms for both languages', () => {
    const forms = (one: string, other: string) => ({ one, other });
    expect(translatePlural('en', 1, forms('{count} set', '{count} sets'))).toBe('1 set');
    expect(translatePlural('en', 2, forms('{count} set', '{count} sets'))).toBe('2 sets');
    expect(translatePlural('de', 1, forms('{count} Satz', '{count} Sätze'))).toBe('1 Satz');
    expect(translatePlural('de', 2, forms('{count} Satz', '{count} Sätze'))).toBe('2 Sätze');
    expect(formatTrainingSummary('en', { sets: 1, reps: 1, volumeKg: 24 })).toBe(
      '1 set · 1 rep · 24 kg',
    );
    expect(formatTrainingSummary('en', { sets: 2, reps: 27, volumeKg: 648 })).toBe(
      '2 sets · 27 reps · 648 kg',
    );
    expect(formatTrainingSummary('de', { sets: 1, reps: 1, volumeKg: 24 })).toBe(
      '1 Satz · 1 Wiederholung · 24 kg',
    );
    expect(formatTrainingSummary('de', { sets: 2, reps: 27, volumeKg: 648.5 })).toBe(
      '2 Sätze · 27 Wiederholungen · 648,5 kg',
    );
    expect(
      formatDaySummary('en', { trainings: 1, sets: 1, reps: 1, volumeKg: 24 }),
    ).toBe('1 training · 1 set · 1 rep · 24 kg');
    expect(
      formatDaySummary('de', { trainings: 2, sets: 4, reps: 54, volumeKg: 1296 }),
    ).toBe('2 Trainings · 4 Sätze · 54 Wiederholungen · 1296 kg');
  });
});

describe('language persistence', () => {
  it('reads only supported languages and falls back to English', () => {
    const storage = new MemoryStorage();
    expect(readStoredLanguage(storage)).toBe('en');
    storage.setItem(LANGUAGE_STORAGE_KEY, 'de');
    expect(readStoredLanguage(storage)).toBe('de');
    storage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    expect(readStoredLanguage(storage)).toBe('en');
    expect(readStoredLanguage(null)).toBe('en');
    const broken: Storage = {
      ...storage,
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    Object.setPrototypeOf(broken, storage);
    expect(readStoredLanguage(broken)).toBe('en');
  });

  it('saves the selected language and tolerates storage errors', () => {
    const storage = new MemoryStorage();
    saveLanguage('de', storage);
    expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('de');
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    } as unknown as Storage;
    expect(() => saveLanguage('de', throwing)).not.toThrow();
  });
});

describe('I18nProvider', () => {
  it('starts in English even when the browser language is German', () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'language');
    Object.defineProperty(navigator, 'language', { configurable: true, value: 'de-DE' });
    try {
      render(
        <I18nProvider>
          <Probe />
        </I18nProvider>,
      );
      expect(screen.getByTestId('lang')).toHaveTextContent('en');
      expect(screen.getByTestId('title')).toHaveTextContent('New training');
      expect(document.documentElement.lang).toBe('en');
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'language', original);
      }
    }
  });

  it('restores a stored German language on startup', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'de');
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('lang')).toHaveTextContent('de');
    expect(screen.getByTestId('title')).toHaveTextContent('Neues Training');
    expect(document.documentElement.lang).toBe('de');
  });

  it('ignores invalid stored values and unavailable storage', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es');
    const { unmount } = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    unmount();

    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    fireEvent.click(screen.getByRole('button', { name: 'switch-de' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('de');
    expect(screen.getByTestId('title')).toHaveTextContent('Neues Training');
    expect(setSpy).toHaveBeenCalled();
    getSpy.mockRestore();
    setSpy.mockRestore();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
  });

  it('switches languages immediately and persists the choice', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('plural')).toHaveTextContent('2 sets');
    fireEvent.click(screen.getByRole('button', { name: 'switch-de' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('de');
    expect(screen.getByTestId('title')).toHaveTextContent('Neues Training');
    expect(screen.getByTestId('plural')).toHaveTextContent('2 Sätze');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('de');
    fireEvent.click(screen.getByRole('button', { name: 'switch-en' }));
    expect(screen.getByTestId('title')).toHaveTextContent('New training');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });
});
