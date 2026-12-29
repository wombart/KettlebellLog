import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExercisePicker } from './ExercisePicker';
import { I18nProvider } from '../../i18n/i18n';
import { LanguageProbe } from '../../test/helpers';
import { RECENT_EXERCISES_STORAGE_KEY } from '../../domain/recentExercises';
import type { ExerciseDefinition } from '../../domain/exerciseCatalog';

function Harness({
  currentCatalogId,
  onSelect,
}: {
  currentCatalogId?: string | null;
  onSelect?: (definition: ExerciseDefinition) => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <I18nProvider>
      <LanguageProbe />
      <button type="button" onClick={() => setOpen(true)}>
        open-picker
      </button>
      {open && (
        <ExercisePicker
          currentCatalogId={currentCatalogId}
          onSelect={(definition) => onSelect?.(definition)}
          onClose={() => setOpen(false)}
        />
      )}
    </I18nProvider>
  );
}

function optionNames(dialog: HTMLElement): string[] {
  return Array.from(dialog.querySelectorAll<HTMLButtonElement>('.picker-option')).map(
    (button) => button.textContent ?? '',
  );
}

describe('ExercisePicker', () => {
  it('opens as a dialog with search focus, category chips and grouped options', () => {
    render(<Harness />);
    const dialog = screen.getByRole('dialog', { name: 'Select exercise' });
    expect(screen.getByLabelText('Search exercises')).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();

    const chips = within(dialog).getByRole('group', { name: 'Categories' });
    for (const name of [
      'All',
      'Swings & Snatches',
      'Pressing & Jerks',
      'Squats & Lunges',
      'Lifting & Pulling',
      'Rotation & Core',
      'Carries & Walks',
    ]) {
      expect(within(chips).getByRole('button', { name })).toBeInTheDocument();
    }
    expect(within(chips).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(optionNames(dialog)).toHaveLength(29);
    expect(within(dialog).getByRole('heading', { name: 'Swings & Snatches' })).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Carries & Walks' })).toBeInTheDocument();
  });

  it('filters by category and shows only that category', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Pressing & Jerks' }));

    expect(within(dialog).getByRole('button', { name: 'Pressing & Jerks' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(optionNames(dialog)).toEqual([
      'Overhead Press',
      'Push Press',
      'Kettlebell Jerk',
      'Floor Press',
      'Lateral Raise',
    ]);
    expect(within(dialog).queryByRole('button', { name: 'Kettlebell Swing' })).toBeNull();
    expect(within(dialog).queryByRole('heading', { name: 'Swings & Snatches' })).toBeNull();

    await user.click(within(dialog).getByRole('button', { name: 'All' }));
    expect(optionNames(dialog)).toHaveLength(29);
  });

  it('searches English exercise names case-insensitively', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const dialog = screen.getByRole('dialog');
    await user.type(screen.getByLabelText('Search exercises'), 'PRESS');

    expect(optionNames(dialog)).toEqual(['Overhead Press', 'Push Press', 'Floor Press']);
    expect(within(dialog).getByRole('heading', { name: 'Pressing & Jerks' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('heading', { name: 'Swings & Snatches' })).toBeNull();

    await user.clear(screen.getByLabelText('Search exercises'));
    expect(optionNames(dialog)).toHaveLength(29);
  });

  it('switches labels, categories and search language while open', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'probe-de' }));

    const dialog = screen.getByRole('dialog', { name: 'Übung auswählen' });
    expect(within(dialog).getByRole('button', { name: 'Alle' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Drücken & Stoßen' })).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Schwung & Reißen' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Übungen durchsuchen'), 'rucken');
    expect(optionNames(dialog)).toEqual(['Schulterdrücken']);

    await user.clear(screen.getByLabelText('Übungen durchsuchen'));
    await user.type(screen.getByLabelText('Übungen durchsuchen'), 'swing');
    expect(optionNames(dialog)).toEqual([
      'Kettlebell Swing',
      'Einarmiger Swing',
      'Amerikanischer Swing',
    ]);
  });

  it('combines category filter and search and shows a no-results hint', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Swings & Snatches' }));
    await user.type(screen.getByLabelText('Search exercises'), 'press');

    expect(optionNames(dialog)).toEqual([]);
    expect(within(dialog).getByRole('status')).toHaveTextContent('No exercises found.');

    await user.clear(screen.getByLabelText('Search exercises'));
    await user.type(screen.getByLabelText('Search exercises'), 'zzzz');
    expect(within(dialog).getByRole('status')).toHaveTextContent('No exercises found.');
  });

  it('shows recently used exercises only without filters, with localized labels and names', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      RECENT_EXERCISES_STORAGE_KEY,
      JSON.stringify(['overhead-press', 'kettlebell-swing', 'unknown-id']),
    );
    render(<Harness />);
    const dialog = screen.getByRole('dialog');

    const recentRegion = within(dialog).getByRole('region', { name: 'Recently used' });
    expect(within(recentRegion).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Overhead Press',
      'Kettlebell Swing',
    ]);

    await user.type(screen.getByLabelText('Search exercises'), 'swing');
    expect(within(dialog).queryByRole('heading', { name: 'Recently used' })).toBeNull();

    await user.clear(screen.getByLabelText('Search exercises'));
    await user.click(within(dialog).getByRole('button', { name: 'Swings & Snatches' }));
    expect(within(dialog).queryByRole('heading', { name: 'Recently used' })).toBeNull();

    await user.click(within(dialog).getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('button', { name: 'probe-de' }));
    const germanDialog = screen.getByRole('dialog', { name: 'Übung auswählen' });
    const germanRecent = within(germanDialog).getByRole('region', { name: 'Zuletzt verwendet' });
    expect(within(germanRecent).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Schulterdrücken',
      'Kettlebell Swing',
    ]);
  });

  it('hides the recently used section when there is no history', () => {
    render(<Harness />);
    expect(screen.queryByRole('heading', { name: 'Recently used' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Recently used' })).toBeNull();
  });

  it('selects an exercise, marks the current one and closes the dialog', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness currentCatalogId="push-press" onSelect={onSelect} />);
    const dialog = screen.getByRole('dialog');

    const pushPressButtons = within(dialog).getAllByRole('button', { name: 'Push Press' });
    expect(pushPressButtons[0]).toHaveAttribute('aria-current', 'true');
    const pressButtons = within(dialog).getAllByRole('button', { name: 'Overhead Press' });
    expect(pressButtons[0]).not.toHaveAttribute('aria-current');

    await user.type(screen.getByLabelText('Search exercises'), 'overhead');
    await user.click(within(dialog).getByRole('button', { name: 'Overhead Press' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toMatchObject({
      id: 'overhead-press',
      name: { en: 'Overhead Press', de: 'Schulterdrücken' },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'open-picker' })).toBeInTheDocument();
  });

  it('closes on Escape and on backdrop click', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'open-picker' }));
    const dialog = screen.getByRole('dialog');
    await user.click(dialog.parentElement as HTMLElement);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('traps keyboard focus inside the dialog', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const dialog = screen.getByRole('dialog');
    const closeButton = within(dialog).getByRole('button', { name: 'Close' });
    const options = dialog.querySelectorAll<HTMLButtonElement>('.picker-option');
    const lastOption = options[options.length - 1];

    lastOption.focus();
    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(lastOption).toHaveFocus();
  });
});
