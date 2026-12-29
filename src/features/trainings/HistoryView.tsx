import { useId, useState } from 'react';
import { resolveExerciseName } from '../../domain/shareModel';
import { computeDayTotals, computeTrainingTotals } from '../../domain/totals';
import type { Training } from '../../domain/types';
import { formatDaySummary, formatTrainingSummary } from '../../i18n/summary';
import { useI18n } from '../../i18n/i18n';

interface HistoryViewProps {
  trainings: Training[];
  onEdit: (training: Training) => void;
  onDelete: (id: string) => Promise<void> | void;
  onCreate: () => void;
}

interface DayGroup {
  date: string;
  trainings: Training[];
}

function groupByDay(trainings: Training[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const training of trainings) {
    const last = groups[groups.length - 1];
    if (last && last.date === training.date) {
      last.trainings.push(training);
    } else {
      groups.push({ date: training.date, trainings: [training] });
    }
  }
  return groups;
}

export function HistoryView({ trainings, onEdit, onDelete, onCreate }: HistoryViewProps) {
  const { lang, t, formatDate, formatWeight } = useI18n();
  const [pendingDelete, setPendingDelete] = useState<Training | null>(null);
  const confirmTitleId = useId();
  const confirmTextId = useId();

  if (trainings.length === 0) {
    return (
      <section className="card empty-state">
        <h2>{t('history.empty.title')}</h2>
        <p>{t('history.empty.text')}</p>
        <button type="button" className="primary" onClick={onCreate}>
          {t('history.empty.action')}
        </button>
      </section>
    );
  }

  const groups = groupByDay(trainings);

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    const id = pendingDelete.id;
    setPendingDelete(null);
    await onDelete(id);
  };

  return (
    <div className="history-view">
      {groups.map((group) => {
        const formattedDate = formatDate(group.date);
        const dayTotals = computeDayTotals(group.trainings);
        return (
          <section
            key={group.date}
            className="day-group"
            aria-label={formattedDate}
          >
            <div className="day-header">
              <h2>{formattedDate}</h2>
              <p className="day-summary">
                <span>{t('history.daySummary')}: </span>
                {formatDaySummary(lang, dayTotals)}
              </p>
            </div>

            {group.trainings.map((training, index) => {
              const n = index + 1;
              return (
                <article className="card training-card" key={training.id}>
                  <div className="training-header">
                    <h3>{t('history.training', { n })}</h3>
                    <div className="training-actions">
                      <button
                        type="button"
                        className="secondary small"
                        aria-label={t('history.editAria', { n, date: formattedDate })}
                        onClick={() => onEdit(training)}
                      >
                        {t('common.edit')}
                      </button>
                      <button
                        type="button"
                        className="secondary small danger"
                        aria-label={t('history.deleteAria', { n, date: formattedDate })}
                        onClick={() => setPendingDelete(training)}
                      >
                        {t('common.delete')}
                      </button>
                    </div>
                  </div>

                  <p className="training-meta">
                    {formattedDate}
                    {training.durationMinutes !== null
                      ? ` · ${t('history.duration', { minutes: training.durationMinutes })}`
                      : ''}
                  </p>

                  {training.note && (
                    <p className="training-note">
                      <span>{t('form.note')}: </span>
                      {training.note}
                    </p>
                  )}

                  <ul className="history-exercises">
                    {training.exercises.map((exercise) => (
                      <li key={exercise.id}>
                        <div className="exercise-line">
                          <strong>{resolveExerciseName(exercise, lang)}</strong>
                        </div>
                        <ul className="set-list">
                          {exercise.sets.map((set) => (
                            <li key={set.id}>
                              {set.reps} × {formatWeight(set.weightKg)}
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>

                  <p className="totals-line">
                    {formatTrainingSummary(lang, computeTrainingTotals(training))}
                  </p>
                </article>
              );
            })}
          </section>
        );
      })}

      {pendingDelete && (
        <div className="modal-backdrop">
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={confirmTitleId}
            aria-describedby={confirmTextId}
          >
            <h2 id={confirmTitleId}>{t('delete.title')}</h2>
            <p id={confirmTextId}>{t('delete.text')}</p>
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setPendingDelete(null)}
              >
                {t('common.cancel')}
              </button>
              <button type="button" className="primary danger" onClick={confirmDelete}>
                {t('delete.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
