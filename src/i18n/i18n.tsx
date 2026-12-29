import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type MessageKey } from './messages.en';
import { de } from './messages.de';
import {
  formatDate as formatDateRaw,
  formatNumber as formatNumberRaw,
  formatWeight as formatWeightRaw,
} from './format';
import { DEFAULT_LANGUAGE, type Language } from './types';

export const LANGUAGE_STORAGE_KEY = 'kettlebell-log.language.v1';

const MESSAGES: Record<Language, Record<string, string>> = { en, de };

export type TranslateParams = Record<string, string | number>;

export interface PluralForms {
  one: string;
  other: string;
}

function getDefaultStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage;
  } catch {
    return null;
  }
}

export function readStoredLanguage(storage: Storage | null = getDefaultStorage()): Language {
  if (!storage) {
    return DEFAULT_LANGUAGE;
  }
  try {
    const value = storage.getItem(LANGUAGE_STORAGE_KEY);
    return value === 'en' || value === 'de' ? value : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function saveLanguage(lang: Language, storage: Storage | null = getDefaultStorage()): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // storage may be unavailable (e.g. private mode); the in-memory choice still works
  }
}

export function translate(
  lang: Language,
  key: MessageKey,
  params?: TranslateParams,
  tables: Record<Language, Record<string, string>> = MESSAGES,
): string {
  const template = tables[lang]?.[key] ?? tables.en[key] ?? key;
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function translatePlural(
  lang: Language,
  count: number,
  forms: PluralForms,
): string {
  const rule = new Intl.PluralRules(lang).select(count);
  const template = rule === 'one' ? forms.one : forms.other;
  return template.replace(/\{count\}/g, String(count));
}

export interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: MessageKey, params?: TranslateParams) => string;
  tp: (count: number, forms: PluralForms) => string;
  formatDate: (isoDate: string) => string;
  formatWeight: (kg: number) => string;
  formatNumber: (value: number, maxFractionDigits?: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => readStoredLanguage());

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    saveLanguage(next);
    setLangState(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: (key, params) => translate(lang, key, params),
      tp: (count, forms) => translatePlural(lang, count, forms),
      formatDate: (isoDate) => formatDateRaw(isoDate, lang),
      formatWeight: (kg) => formatWeightRaw(kg, lang),
      formatNumber: (value, maxFractionDigits = 2) =>
        formatNumberRaw(value, lang, maxFractionDigits),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
