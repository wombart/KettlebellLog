import { useId, useState, type FormEvent } from 'react';
import { db, type KettlebellDb } from '../../db/db';
import { createTraining, updateTraining } from '../../db/repository';
import { todayLocalIso } from '../../domain/date';
import type { ExerciseDefinition } from '../../domain/exerciseCatalog';
import { newId } from '../../domain/ids';
import { resolveExerciseName } from '../../domain/shareModel';
import type { Training } from '../../domain/types';
import {
  validateTrainingInput,
  type ExerciseInput,
  type SetInput,
  type TrainingInput,
  type ValidationError,
} from '../../domain/validation';
import { useI18n } from '../../i18n/i18n';
import type { MessageKey } from '../../i18n/messages.en';
import type { Language } from '../../i18n/types';
import { ExercisePicker } from './ExercisePicker';

interface TrainingFormProps {
  database?: KettlebellDb;
  editingTraining?: Training;
  onSaved: (training: Training, mode: 'created' | 'updated') => void | Promise<void>;
  onCancelEdit?: () => void;
}

type PickerState = { mode: 'add' } | { mode: 'change'; exerciseIndex: number } | null;

function emptySet(): SetInput {
  return { id: newId(), reps: '', weightKg: '' };
}

function toExerciseInputs(training?: Training): ExerciseInput[] {
  if (!training) {
    return [];
  }
  return training.exercises.map((exercise) => ({
    id: exercise.id,
    catalogId: exercise.catalogId,
    names: { ...exercise.names },
    sets: exercise.sets.map((set) => ({
      id: set.id,
      reps: String(set.reps),
      weightKg: String(set.weightKg),
    })),
  }));
}

function exerciseDisplayName(exercise: ExerciseInput, lang: Language): string {
  if (!exercise.catalogId || !exercise.names) {
    return '';
  }
  return resolveExerciseName(
    { catalogId: exercise.catalogId, names: exercise.names },
    lang,
  );
}

export function TrainingForm({
  database = db,
  editingTraining,
  onSaved,
  onCancelEdit,
}: TrainingFormProps) {
  const { lang, t } = useI18n();
  const baseId = useId();

  const [date, setDate] = useState(() => editingTraining?.date ?? todayLocalIso());
  const [duration, setDuration] = useState(() =>
    editingTraining?.durationMinutes != null ? String(editingTraining.durationMinutes) : '',
  );
  const [note, setNote] = useState(() => editingTraining?.note ?? '');
  const [exercises, setExercises] = useState<ExerciseInput[]>(() =>
    toExerciseInputs(editingTraining),
  );
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [formErrorKey, setFormErrorKey] = useState<MessageKey | null>(null);
  const [picker, setPicker] = useState<PickerState>(null);
  const [saving, setSaving] = useState(false);

  const errorFor = (path: string): ValidationError | undefined =>
    errors.find((error) => error.path === path);
  const messageFor = (error: ValidationError): string =>
    t(`validation.${error.code}` as MessageKey);

  const handleExerciseSelected = (definition: ExerciseDefinition) => {
    if (!picker) {
      return;
    }
    if (picker.mode === 'add') {
      setExercises((previous) => [
        ...previous,
        {
          id: newId(),
          catalogId: definition.id,
          names: { ...definition.name },
          sets: [emptySet()],
        },
      ]);
    } else {
      setExercises((previous) =>
        previous.map((exercise, index) =>
          index === picker.exerciseIndex
            ? { ...exercise, catalogId: definition.id, names: { ...definition.name } }
            : exercise,
        ),
      );
    }
  };

  const removeExercise = (exerciseIndex: number) => {
    setExercises((previous) => previous.filter((_, index) => index !== exerciseIndex));
  };

  const addSet = (exerciseIndex: number) => {
    setExercises((previous) =>
      previous.map((exercise, index) =>
        index === exerciseIndex
          ? { ...exercise, sets: [...exercise.sets, emptySet()] }
          : exercise,
      ),
    );
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    setExercises((previous) =>
      previous.map((exercise, index) =>
        index === exerciseIndex
          ? { ...exercise, sets: exercise.sets.filter((_, i) => i !== setIndex) }
          : exercise,
      ),
    );
  };

  const updateSet = (exerciseIndex: number, setIndex: number, patch: Partial<SetInput>) => {
    setExercises((previous) =>
      previous.map((exercise, index) =>
        index === exerciseIndex
          ? {
              ...exercise,
              sets: exercise.sets.map((set, i) =>
                i === setIndex ? { ...set, ...patch } : set,
              ),
            }
          : exercise,
      ),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input: TrainingInput = {
      date,
      durationMinutes: duration,
      note,
      exercises,
    };
    const result = validateTrainingInput(input, editingTraining);
    if (!result.ok) {
      setErrors(result.errors);
      setFormErrorKey(null);
      return;
    }

    setErrors([]);
    setFormErrorKey(null);
    setSaving(true);
    try {
      const now = new Date().toISOString();
      if (editingTraining) {
        const updated: Training = {
          ...editingTraining,
          ...result.value,
          updatedAt: now,
        };
        await updateTraining(updated, database);
        await onSaved(updated, 'updated');
      } else {
        const created: Training = {
          id: newId(),
          ...result.value,
          createdAt: now,
          updatedAt: now,
        };
        await createTraining(created, database);
        await onSaved(created, 'created');
        setDate(todayLocalIso());
        setDuration('');
        setNote('');
        setExercises([]);
      }
    } catch {
      setFormErrorKey('common.error');
    } finally {
      setSaving(false);
    }
  };

  const dateError = errorFor('date');
  const durationError = errorFor('durationMinutes');
  const exercisesError = errorFor('exercises');
  const dateErrorId = `${baseId}-date-error`;
  const durationErrorId = `${baseId}-duration-error`;

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <h2>{editingTraining ? t('form.title.edit') : t('form.title.new')}</h2>

      <div className="form-grid">
        <div className="field">
          <label htmlFor={`${baseId}-date`}>{t('form.date')}</label>
          <input
            id={`${baseId}-date`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={dateError ? true : undefined}
            aria-describedby={dateError ? dateErrorId : undefined}
          />
          {dateError && (
            <p id={dateErrorId} role="alert" className="field-error">
              {messageFor(dateError)}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${baseId}-duration`}>{t('form.duration')}</label>
          <input
            id={`${baseId}-duration`}
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            aria-invalid={durationError ? true : undefined}
            aria-describedby={durationError ? durationErrorId : undefined}
          />
          {durationError && (
            <p id={durationErrorId} role="alert" className="field-error">
              {messageFor(durationError)}
            </p>
          )}
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${baseId}-note`}>{t('form.note')}</label>
        <textarea
          id={`${baseId}-note`}
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      <section className="form-exercises" aria-labelledby={`${baseId}-exercises-heading`}>
        <div className="section-header">
          <h3 id={`${baseId}-exercises-heading`}>{t('form.exercises')}</h3>
          <button
            type="button"
            className="secondary"
            onClick={() => setPicker({ mode: 'add' })}
          >
            {t('form.addExercise')}
          </button>
        </div>

        {exercises.length === 0 && <p className="muted">{t('form.noExercises')}</p>}
        {exercisesError && (
          <p role="alert" className="field-error">
            {messageFor(exercisesError)}
          </p>
        )}

        {exercises.map((exercise, exerciseIndex) => {
          const name = exerciseDisplayName(exercise, lang);
          const exerciseErrors = errors.filter(
            (error) =>
              error.path === `exercises.${exerciseIndex}.catalogId` ||
              error.path === `exercises.${exerciseIndex}.name` ||
              error.path === `exercises.${exerciseIndex}.sets`,
          );

          return (
            <article className="exercise-card" key={exercise.id}>
              <div className="exercise-header">
                <h4>{name}</h4>
                <div className="exercise-actions">
                  <button
                    type="button"
                    className="link-button"
                    aria-label={t('form.changeExerciseAria', { name })}
                    onClick={() => setPicker({ mode: 'change', exerciseIndex })}
                  >
                    {t('form.changeExercise')}
                  </button>
                  <button
                    type="button"
                    className="link-button danger"
                    aria-label={t('form.removeExerciseAria', { name })}
                    onClick={() => removeExercise(exerciseIndex)}
                  >
                    {t('form.removeExercise')}
                  </button>
                </div>
              </div>

              {exerciseErrors.map((error) => (
                <p key={`${error.code}-${error.path}`} role="alert" className="field-error">
                  {messageFor(error)}
                </p>
              ))}

              <div className="sets">
                {exercise.sets.map((set, setIndex) => {
                  const repsError = errorFor(
                    `exercises.${exerciseIndex}.sets.${setIndex}.reps`,
                  );
                  const weightError = errorFor(
                    `exercises.${exerciseIndex}.sets.${setIndex}.weightKg`,
                  );
                  const repsId = `${baseId}-ex${exerciseIndex}-set${setIndex}-reps`;
                  const weightId = `${baseId}-ex${exerciseIndex}-set${setIndex}-weight`;
                  return (
                    <div className="set-row" key={set.id}>
                      <span className="set-label">
                        {t('form.setNumber', { n: setIndex + 1 })}
                      </span>
                      <div className="field compact">
                        <label htmlFor={repsId}>{t('form.reps')}</label>
                        <input
                          id={repsId}
                          type="number"
                          inputMode="numeric"
                          min="1"
                          step="1"
                          value={set.reps}
                          onChange={(event) =>
                            updateSet(exerciseIndex, setIndex, { reps: event.target.value })
                          }
                          aria-invalid={repsError ? true : undefined}
                          aria-describedby={repsError ? `${repsId}-error` : undefined}
                        />
                        {repsError && (
                          <p id={`${repsId}-error`} role="alert" className="field-error">
                            {messageFor(repsError)}
                          </p>
                        )}
                      </div>
                      <div className="field compact">
                        <label htmlFor={weightId}>{t('form.weight')}</label>
                        <input
                          id={weightId}
                          type="text"
                          inputMode="decimal"
                          value={set.weightKg}
                          onChange={(event) =>
                            updateSet(exerciseIndex, setIndex, {
                              weightKg: event.target.value,
                            })
                          }
                          aria-invalid={weightError ? true : undefined}
                          aria-describedby={weightError ? `${weightId}-error` : undefined}
                        />
                        {weightError && (
                          <p id={`${weightId}-error`} role="alert" className="field-error">
                            {messageFor(weightError)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={t('form.removeSetAria', { n: setIndex + 1 })}
                        onClick={() => removeSet(exerciseIndex, setIndex)}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="secondary small"
                onClick={() => addSet(exerciseIndex)}
              >
                {t('form.addSet')}
              </button>
            </article>
          );
        })}
      </section>

      {formErrorKey && (
        <p role="alert" className="field-error">
          {t(formErrorKey)}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {editingTraining ? t('form.saveChanges') : t('form.save')}
        </button>
        {editingTraining && onCancelEdit && (
          <button type="button" className="secondary" onClick={onCancelEdit}>
            {t('common.cancel')}
          </button>
        )}
      </div>

      {picker && (
        <ExercisePicker
          currentCatalogId={
            picker.mode === 'change'
              ? exercises[picker.exerciseIndex]?.catalogId ?? null
              : null
          }
          onSelect={handleExerciseSelected}
          onClose={() => setPicker(null)}
        />
      )}
    </form>
  );
}
