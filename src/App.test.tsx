import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { getTraining, listAllTrainings } from './db/repository';
import type { KettlebellDb } from './db/db';
import { todayLocalIso } from './domain/date';
import { formatDate } from './i18n/format';
import { LANGUAGE_STORAGE_KEY } from './i18n/i18n';
import { createTestDb, makeTraining } from './test/helpers';

const openDatabases: KettlebellDb[] = [];

function renderApp() {
  const database = createTestDb();
  openDatabases.push(database);
  const user = userEvent.setup();
  const utils = render(<App database={database} />);
  return { database, user, ...utils };
}

afterEach(async () => {
  while (openDatabases.length > 0) {
    const database = openDatabases.pop()!;
    database.close();
    await database.delete();
  }
});

async function addExercise(
  user: ReturnType<typeof userEvent.setup>,
  searchTerm: string,
  optionName: string,
  labels: { add?: string; search?: string; dialog?: string } = {},
) {
  await user.click(screen.getByRole('button', { name: labels.add ?? 'Add exercise' }));
  const dialog = screen.getByRole('dialog', { name: labels.dialog ?? 'Select exercise' });
  if (searchTerm) {
    await user.type(within(dialog).getByLabelText(labels.search ?? 'Search exercises'), searchTerm);
  }
  await user.click(within(dialog).getByRole('button', { name: optionName }));
}

async function fillSet(
  user: ReturnType<typeof userEvent.setup>,
  index: number,
  reps: string,
  weight: string,
  labels: { reps?: string; weight?: string } = {},
) {
  const repsInputs = screen.getAllByLabelText(labels.reps ?? 'Reps');
  const weightInputs = screen.getAllByLabelText(labels.weight ?? 'Weight (kg)');
  await user.clear(repsInputs[index]);
  await user.type(repsInputs[index], reps);
  await user.clear(weightInputs[index]);
  await user.type(weightInputs[index], weight);
}

async function createSampleTraining(user: ReturnType<typeof userEvent.setup>, database: KettlebellDb) {
  await user.type(screen.getByLabelText('Duration (minutes)'), '45');
  await user.type(screen.getByLabelText('Note'), 'Session');
  await addExercise(user, 'overhead', 'Overhead Press');
  await fillSet(user, 0, '15', '24');
  await user.click(screen.getByRole('button', { name: 'Add set' }));
  await fillSet(user, 1, '12', '24');
  await user.click(screen.getByRole('button', { name: 'Save training' }));
  await waitFor(async () => {
    expect(await listAllTrainings(database)).toHaveLength(1);
  });
}

describe('App shell', () => {
  it('starts in English even with a German browser language and renders all tabs', () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'language');
    Object.defineProperty(navigator, 'language', { configurable: true, value: 'de-DE' });
    try {
      renderApp();
      expect(screen.getByRole('heading', { name: 'Kettlebell Log' })).toBeInTheDocument();
      for (const name of ['Log', 'History', 'Share']) {
        expect(screen.getByRole('button', { name })).toBeInTheDocument();
      }
      expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(screen.getByRole('button', { name: 'Deutsch' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(document.documentElement.lang).toBe('en');
      expect(screen.getByRole('heading', { name: 'New training' })).toBeInTheDocument();
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'language', original);
      }
    }
  });

  it('switches language immediately, updates lang and persists across remounts', async () => {
    const { user, unmount } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Deutsch' }));

    expect(screen.getByRole('button', { name: 'Erfassen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Historie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Teilen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deutsch' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Neues Training' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('de');

    unmount();
    const database = createTestDb();
    openDatabases.push(database);
    render(<App database={database} />);
    expect(screen.getByRole('heading', { name: 'Neues Training' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Erfassen' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
  });

  it('shows every main area in both languages without leftover texts', async () => {
    const { user } = renderApp();
    await user.click(screen.getByRole('button', { name: 'History' }));
    expect(screen.getByText('No trainings yet')).toBeInTheDocument();
    expect(screen.getByText('Log your first kettlebell session to see it here.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log a training' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Share' }));
    expect(screen.getByRole('heading', { name: 'Share' })).toBeInTheDocument();
    expect(screen.getByText('No trainings on this day.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(screen.getByRole('heading', { name: 'Teilen' })).toBeInTheDocument();
    expect(screen.getByText('Für diesen Tag sind keine Trainings vorhanden.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Historie' }));
    expect(screen.getByText('Noch keine Trainings')).toBeInTheDocument();
    expect(
      screen.getByText('Erfasse deine erste Kettlebell-Einheit, um sie hier zu sehen.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Training erfassen' })).toBeInTheDocument();
  });
});

describe('Training form', () => {
  it('uses today as default date and has no free-text exercise name field', () => {
    renderApp();
    expect(screen.getByLabelText('Date')).toHaveValue(todayLocalIso());
    expect(screen.getByText('No exercises added yet.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /exercise name/i })).toBeNull();
  });

  it('adds exercises through the picker, manages sets, changes exercises and keeps order', async () => {
    const { user } = renderApp();

    await addExercise(user, 'overhead', 'Overhead Press');
    expect(screen.getByRole('heading', { level: 4, name: 'Overhead Press' })).toBeInTheDocument();
    expect(screen.getAllByLabelText('Reps')).toHaveLength(1);
    expect(screen.queryByRole('textbox', { name: /exercise name/i })).toBeNull();

    await fillSet(user, 0, '15', '24');
    await user.click(screen.getByRole('button', { name: 'Add set' }));
    await fillSet(user, 1, '12', '24');

    await user.click(screen.getByRole('button', { name: 'Change exercise Overhead Press' }));
    const dialog = screen.getByRole('dialog', { name: 'Select exercise' });
    await user.type(within(dialog).getByLabelText('Search exercises'), 'goblet');
    await user.click(within(dialog).getByRole('button', { name: 'Goblet Squat' }));

    expect(screen.getByRole('heading', { level: 4, name: 'Goblet Squat' })).toBeInTheDocument();
    expect(
      (screen.getAllByLabelText('Reps') as HTMLInputElement[]).map((input) => input.value),
    ).toEqual(['15', '12']);
    expect(
      (screen.getAllByLabelText('Weight (kg)') as HTMLInputElement[]).map((input) => input.value),
    ).toEqual(['24', '24']);

    await user.click(screen.getByRole('button', { name: 'Remove set 2' }));
    expect(screen.getAllByLabelText('Reps')).toHaveLength(1);

    await addExercise(user, 'kettlebell swing', 'Kettlebell Swing');
    expect(
      screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent),
    ).toEqual(['Goblet Squat', 'Kettlebell Swing']);

    await user.click(screen.getByRole('button', { name: 'Remove exercise Goblet Squat' }));
    expect(screen.queryByRole('heading', { level: 4, name: 'Goblet Squat' })).toBeNull();
  });

  it('validates inputs, shows errors in the active language and never saves invalid data', async () => {
    const { user, database } = renderApp();

    await user.click(screen.getByRole('button', { name: 'Save training' }));
    expect(screen.getByText('Add at least one exercise.')).toBeInTheDocument();

    await addExercise(user, 'overhead', 'Overhead Press');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '' } });
    await user.clear(screen.getByLabelText('Duration (minutes)'));
    await user.type(screen.getByLabelText('Duration (minutes)'), '-5');
    await user.click(screen.getByRole('button', { name: 'Save training' }));
    expect(screen.getByText('Please enter a date.')).toBeInTheDocument();
    expect(
      screen.getByText('Duration must be a positive whole number of minutes.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Reps must be a positive whole number.')).toBeInTheDocument();
    expect(
      screen.getByText('Weight must be 0 or more with at most one decimal place.'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-29' } });
    await user.clear(screen.getByLabelText('Duration (minutes)'));
    await user.type(screen.getByLabelText('Duration (minutes)'), '45');

    await fillSet(user, 0, '0', '-1');
    await user.click(screen.getByRole('button', { name: 'Save training' }));
    expect(screen.getByText('Reps must be a positive whole number.')).toBeInTheDocument();
    expect(
      screen.getByText('Weight must be 0 or more with at most one decimal place.'),
    ).toBeInTheDocument();

    await fillSet(user, 0, '1.5', '12,5');
    await user.click(screen.getByRole('button', { name: 'Save training' }));
    expect(screen.getByText('Reps must be a positive whole number.')).toBeInTheDocument();

    await fillSet(user, 0, '10', '12.55');
    await user.click(screen.getByRole('button', { name: 'Save training' }));
    expect(
      screen.getByText('Weight must be 0 or more with at most one decimal place.'),
    ).toBeInTheDocument();
    await waitFor(async () => {
      expect(await listAllTrainings(database)).toEqual([]);
    });

    await user.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(screen.getByText('Neues Training')).toBeInTheDocument();
    expect(
      screen.getByText('Gewicht muss 0 oder größer mit höchstens einer Nachkommastelle sein.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Bitte ein gültiges Datum eingeben.')).toBeNull();

    await fillSet(user, 0, '10', '12,5', {
      reps: 'Wiederholungen',
      weight: 'Gewicht (kg)',
    });
    await user.click(screen.getByRole('button', { name: 'Training speichern' }));
    await waitFor(async () => {
      const list = await listAllTrainings(database);
      expect(list).toHaveLength(1);
      expect(list[0].date).toBe('2026-12-29');
      expect(list[0].durationMinutes).toBe(45);
      expect(list[0].exercises[0].sets[0]).toMatchObject({ reps: 10, weightKg: 12.5 });
    });
  });

  it('keeps inputs and relabels exercises when the language changes while editing', async () => {
    const { user, database } = renderApp();
    await user.type(screen.getByLabelText('Note'), 'Hallo');
    await user.type(screen.getByLabelText('Duration (minutes)'), '45');
    await addExercise(user, 'overhead', 'Overhead Press');
    await fillSet(user, 0, '10', '12,5');

    await user.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(screen.getByRole('heading', { name: 'Neues Training' })).toBeInTheDocument();
    expect(screen.getByLabelText('Notiz')).toHaveValue('Hallo');
    expect(screen.getByLabelText('Dauer (Minuten)')).toHaveValue(45);
    expect(screen.getByRole('heading', { level: 4, name: 'Schulterdrücken' })).toBeInTheDocument();
    expect(screen.getAllByLabelText('Wiederholungen')[0]).toHaveValue(10);
    expect(screen.getAllByLabelText('Gewicht (kg)')[0]).toHaveValue('12,5');
    expect(document.documentElement.lang).toBe('de');

    await addExercise(user, 'rucken', 'Schulterdrücken', {
      add: 'Übung hinzufügen',
      search: 'Übungen durchsuchen',
      dialog: 'Übung auswählen',
    });
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(2);
    await fillSet(user, 1, '8', '16', {
      reps: 'Wiederholungen',
      weight: 'Gewicht (kg)',
    });

    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getAllByRole('heading', { level: 4, name: 'Overhead Press' })).toHaveLength(2);
    expect(screen.getByLabelText('Note')).toHaveValue('Hallo');
    expect(screen.getAllByLabelText('Reps')[0]).toHaveValue(10);

    await user.click(screen.getByRole('button', { name: 'Save training' }));
    await waitFor(async () => {
      const list = await listAllTrainings(database);
      expect(list).toHaveLength(1);
      expect(list[0].exercises).toHaveLength(2);
    });
  });

  it('saves a training and shows it in the history with totals and formats', async () => {
    const { user, database } = renderApp();
    await createSampleTraining(user, database);
    const today = todayLocalIso();

    expect(await screen.findByRole('status')).toHaveTextContent('Training saved.');
    expect(screen.getByLabelText('Note')).toHaveValue('');
    expect(screen.getByText('No exercises added yet.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'History' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: formatDate(today, 'en') }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Training 1' })).toBeInTheDocument();
    expect(screen.getByText('Overhead Press')).toBeInTheDocument();
    expect(screen.getByText('15 × 24 kg')).toBeInTheDocument();
    expect(screen.getByText('12 × 24 kg')).toBeInTheDocument();
    expect(screen.getByText('Session')).toBeInTheDocument();
    expect(screen.getByText(/45 min/)).toBeInTheDocument();
    expect(screen.getByText('2 sets · 27 reps · 648 kg')).toBeInTheDocument();
    expect(
      screen.getByText(/1 training · 2 sets · 27 reps · 648 kg/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Day summary/)).toBeInTheDocument();
  });

  it('edits a training, recalculates totals and returns to history', async () => {
    const { user, database } = renderApp();
    await createSampleTraining(user, database);
    await user.click(screen.getByRole('button', { name: 'History' }));

    await user.click(await screen.findByRole('button', { name: /Edit training 1 from/ }));
    expect(screen.getByRole('heading', { name: 'Edit training' })).toBeInTheDocument();
    expect(screen.getAllByLabelText('Reps')[0]).toHaveValue(15);
    expect(screen.getByLabelText('Note')).toHaveValue('Session');
    expect(screen.getByLabelText('Duration (minutes)')).toHaveValue(45);

    await fillSet(user, 0, '10', '24');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Training 1' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Training updated.');
    expect(screen.getByText('10 × 24 kg')).toBeInTheDocument();
    expect(screen.getByText('2 sets · 22 reps · 528 kg')).toBeInTheDocument();
    const stored = await listAllTrainings(database);
    expect(stored[0].exercises[0].sets[0]).toMatchObject({ reps: 10, weightKg: 24 });
  });

  it('keeps stored values when editing is cancelled', async () => {
    const { user, database } = renderApp();
    await createSampleTraining(user, database);
    await user.click(screen.getByRole('button', { name: 'History' }));
    await user.click(await screen.findByRole('button', { name: /Edit training 1 from/ }));

    await fillSet(user, 0, '99', '24');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { name: 'New training' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'History' }));
    expect(screen.getByText('15 × 24 kg')).toBeInTheDocument();
    expect(screen.queryByText('99 × 24 kg')).toBeNull();
  });

  it('asks for confirmation before deleting and keeps the training when cancelled', async () => {
    const { user, database } = renderApp();
    await createSampleTraining(user, database);
    await user.click(screen.getByRole('button', { name: 'History' }));

    await user.click(await screen.findByRole('button', { name: /Delete training 1 from/ }));
    let dialog = screen.getByRole('alertdialog', { name: 'Delete training?' });
    expect(within(dialog).getByText('This training will be permanently deleted.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('15 × 24 kg')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Delete training 1 from/ }));
    dialog = screen.getByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Delete training' }));
    expect(await screen.findByText('No trainings yet')).toBeInTheDocument();
    await waitFor(async () => {
      expect(await listAllTrainings(database)).toEqual([]);
    });
  });

  it('shows and edits a training whose catalog entry no longer exists, in the active language', async () => {
    const database = createTestDb();
    openDatabases.push(database);
    const today = todayLocalIso();
    const legacy = makeTraining({
      id: 'legacy',
      date: today,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      exercises: [
        {
          id: 'ex-legacy',
          catalogId: 'removed-exercise',
          names: { en: 'Removed Press', de: 'Entferntes Drücken' },
          sets: [{ id: 's1', reps: 10, weightKg: 20 }],
        },
      ],
    });
    await database.trainings.add(legacy);
    const user = userEvent.setup();
    render(<App database={database} />);

    await user.click(screen.getByRole('button', { name: 'History' }));
    expect(await screen.findByText('Removed Press')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(await screen.findByText('Entferntes Drücken')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Training 1 vom .* bearbeiten/ }));
    expect(
      screen.getByRole('heading', { level: 4, name: 'Entferntes Drücken' }),
    ).toBeInTheDocument();
    const reps = screen.getByLabelText('Wiederholungen');
    await user.clear(reps);
    await user.type(reps, '12');
    await user.click(screen.getByRole('button', { name: 'Änderungen speichern' }));

    expect(await screen.findByText('12 × 20 kg')).toBeInTheDocument();
    const stored = await getTraining('legacy', database);
    expect(stored?.exercises[0].catalogId).toBe('removed-exercise');
    expect(stored?.exercises[0].names).toEqual({
      en: 'Removed Press',
      de: 'Entferntes Drücken',
    });
  });
});
