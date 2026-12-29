import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CATEGORIES,
  EXERCISES,
  getExerciseById,
  searchExercises,
  type ExerciseCategoryId,
  type ExerciseDefinition,
} from '../../domain/exerciseCatalog';
import { getRecentExerciseIds } from '../../domain/recentExercises';
import { useI18n } from '../../i18n/i18n';

interface ExercisePickerProps {
  currentCatalogId?: string | null;
  onSelect: (definition: ExerciseDefinition) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | ExerciseCategoryId;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ExercisePicker({ currentCatalogId, onSelect, onClose }: ExercisePickerProps) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [recents] = useState<string[]>(() => getRecentExerciseIds());

  const dialogRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<Element | null>(null);
  const titleId = useId();
  const searchId = useId();
  const recentId = useId();

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    searchRef.current?.focus();
    return () => {
      const previous = previousFocusRef.current;
      if (previous instanceof HTMLElement && document.contains(previous)) {
        previous.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const dialog = dialogRef.current;
      if (!dialog) {
        return;
      }
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const filtered = useMemo(
    () => searchExercises(query, category === 'all' ? null : category, lang),
    [query, category, lang],
  );

  const showRecents = query.trim() === '' && category === 'all' && recents.length > 0;
  const recentDefinitions = recents
    .map((id) => getExerciseById(id))
    .filter((definition): definition is ExerciseDefinition => Boolean(definition));

  const handleSelect = (definition: ExerciseDefinition) => {
    onSelect(definition);
    onClose();
  };

  const renderOption = (definition: ExerciseDefinition) => (
    <li key={definition.id}>
      <button
        type="button"
        className="picker-option"
        aria-current={currentCatalogId === definition.id ? 'true' : undefined}
        onClick={() => handleSelect(definition)}
      >
        {definition.name[lang]}
      </button>
    </li>
  );

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
      >
        <div className="picker-header">
          <h2 id={titleId}>{t('picker.title')}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            ×
          </button>
        </div>

        <div className="picker-filters">
          <div className="field">
            <label htmlFor={searchId}>{t('picker.search')}</label>
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              className="text-input"
              value={query}
              placeholder={t('picker.searchPlaceholder')}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="chip-row" role="group" aria-label={t('picker.categories')}>
            <button
              type="button"
              className="chip"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              {t('picker.all')}
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="chip"
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                {cat.name[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="picker-list">
          {showRecents && (
            <section aria-labelledby={recentId} className="picker-group">
              <h3 id={recentId}>{t('picker.recent')}</h3>
              <ul className="picker-options">{recentDefinitions.map(renderOption)}</ul>
            </section>
          )}

          {CATEGORIES.map((cat) => {
            const items = filtered.filter((definition) => definition.categoryId === cat.id);
            if (items.length === 0) {
              return null;
            }
            return (
              <section key={cat.id} className="picker-group" aria-label={cat.name[lang]}>
                <h3>{cat.name[lang]}</h3>
                <ul className="picker-options">{items.map(renderOption)}</ul>
              </section>
            );
          })}

          {filtered.length === 0 && (
            <p role="status" className="empty-hint">
              {t('picker.noResults')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export const EXERCISE_COUNT = EXERCISES.length;
