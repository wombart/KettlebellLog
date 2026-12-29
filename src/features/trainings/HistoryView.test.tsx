import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { HistoryView } from './HistoryView';
import { I18nProvider } from '../../i18n/i18n';
import type { Training } from '../../domain/types';
import { LanguageProbe, makeTraining } from '../../test/helpers';

function renderHistory(trainings: Training[]) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const onCreate = vi.fn();
  render(
    <I18nProvider>
      <LanguageProbe />
      <HistoryView
        trainings={trainings}
        onEdit={onEdit}
        onDelete={onDelete}
        onCreate={onCreate}
      />
    </I18nProvider>,
  );
  return { onEdit, onDelete, onCreate };
}

describe('HistoryView', () => {
  it('shows a localized empty state with a create action', async () => {
    const { onCreate } = renderHistory([]);
    expect(screen.getByRole('heading', { name: 'No trainings yet' })).toBeInTheDocument();
    expect(
      screen.getByText('Log your first kettlebell session to see it here.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Log a training' }));
    expect(onCreate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'probe-de' }));
    expect(screen.getByRole('heading', { name: 'Noch keine Trainings' })).toBeInTheDocument();
    screen.getByText('Erfasse deine erste Kettlebell-Einheit, um sie hier zu sehen.');
    fireEvent.click(screen.getByRole('button', { name: 'Training erfassen' }));
    expect(onCreate).toHaveBeenCalledTimes(2);
  });

  it('shows days newest first and numbers trainings within a day newest first', () => {
    const trainings = [
      makeTraining({
        id: 'b',
        date: '2026-12-31',
        createdAt: '2026-12-31T08:00:00.000Z',
        exercises: [
          {
            id: 'e1',
            catalogId: 'deadlift',
            names: { en: 'Deadlift', de: 'Kreuzheben' },
            sets: [{ id: 's1', reps: 5, weightKg: 80 }],
          },
        ],
      }),
      makeTraining({
        id: 'c',
        date: '2026-12-29',
        createdAt: '2026-12-29T18:00:00.000Z',
        exercises: [
          {
            id: 'e2',
            catalogId: 'goblet-squat',
            names: { en: 'Goblet Squat', de: 'Goblet Squat' },
            sets: [{ id: 's2', reps: 10, weightKg: 24 }],
          },
        ],
      }),
      makeTraining({
        id: 'a',
        date: '2026-12-29',
        createdAt: '2026-12-29T10:00:00.000Z',
        exercises: [
          {
            id: 'e3',
            catalogId: 'deadlift',
            names: { en: 'Deadlift', de: 'Kreuzheben' },
            sets: [{ id: 's3', reps: 5, weightKg: 80 }],
          },
        ],
      }),
      {
        ...makeTraining({ id: 'd', date: '2026-12-27', createdAt: '2026-12-27T09:00:00.000Z' }),
        exercises: [
          {
            id: 'e4',
            catalogId: 'lunge',
            names: { en: 'Lunge', de: 'Ausfallschritt' },
            sets: [{ id: 's4', reps: 8, weightKg: 16 }],
          },
        ],
      },
    ];

    renderHistory(trainings);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '31 Dec 2026',
      '29 Dec 2026',
      '27 Dec 2026',
    ]);
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(4);
    expect(within(articles[0]).getByText('Deadlift')).toBeInTheDocument();
    expect(within(articles[1]).getByText('Goblet Squat')).toBeInTheDocument();
    expect(within(articles[2]).getByText('Deadlift')).toBeInTheDocument();
    expect(within(articles[3]).getByText('Lunge')).toBeInTheDocument();
  });

  it('shows day and training summaries including pluralized counts', () => {
    const training = makeTraining({ id: 'a' });
    renderHistory([training, { ...training, id: 'b', createdAt: '2026-12-29T12:00:00.000Z' }]);

    expect(screen.getByText(/Day summary/)).toBeInTheDocument();
    expect(
      screen.getByText(/2 trainings · 4 sets · 54 reps · 1296 kg/),
    ).toBeInTheDocument();
    expect(screen.getAllByText('2 sets · 27 reps · 648 kg')).toHaveLength(2);
    expect(screen.getAllByRole('heading', { name: 'Training 1' })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { name: 'Training 2' })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'probe-de' }));
    expect(screen.getByText(/Tageszusammenfassung/)).toBeInTheDocument();
    expect(
      screen.getByText(/2 Trainings · 4 Sätze · 54 Wiederholungen · 1296 kg/),
    ).toBeInTheDocument();
    expect(screen.getAllByText('2 Sätze · 27 Wiederholungen · 648 kg')).toHaveLength(2);
  });

  it('localizes names, dates, weights and singular forms on language switch', () => {
    const training = makeTraining({
      id: 'single',
      date: '2026-12-29',
      durationMinutes: null,
      note: null,
      exercises: [
        {
          id: 'ex-1',
          catalogId: 'overhead-press',
          names: { en: 'Overhead Press', de: 'Schulterdrücken' },
          sets: [{ id: 's1', reps: 1, weightKg: 12.5 }],
        },
      ],
    });
    renderHistory([training]);

    expect(screen.getAllByText('29 Dec 2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 × 12.5 kg')).toBeInTheDocument();
    expect(screen.getByText('Overhead Press')).toBeInTheDocument();
    expect(screen.getByText('1 set · 1 rep · 12.5 kg')).toBeInTheDocument();
    expect(screen.getByText(/1 training · 1 set · 1 rep · 12.5 kg/)).toBeInTheDocument();
    expect(screen.queryByText(/min/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'probe-de' }));
    expect(screen.getAllByText('29.12.2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 × 12,5 kg')).toBeInTheDocument();
    expect(screen.getByText('Schulterdrücken')).toBeInTheDocument();
    expect(screen.getByText('1 Satz · 1 Wiederholung · 12,5 kg')).toBeInTheDocument();
    expect(
      screen.getByText(/1 Training · 1 Satz · 1 Wiederholung · 12,5 kg/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Overhead Press')).toBeNull();
  });

  it('calls onEdit and asks for confirmation before calling onDelete', async () => {
    const training = makeTraining({ id: 'to-edit' });
    const { onEdit, onDelete } = renderHistory([training]);

    fireEvent.click(screen.getByRole('button', { name: /Edit training 1 from 29 Dec 2026/ }));
    expect(onEdit).toHaveBeenCalledWith(training);

    fireEvent.click(screen.getByRole('button', { name: /Delete training 1 from 29 Dec 2026/ }));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete training?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Delete training 1 from 29 Dec 2026/ }));
    const confirmDialog = screen.getByRole('alertdialog', { name: 'Delete training?' });
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete training' }));
    expect(onDelete).toHaveBeenCalledWith('to-edit');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
