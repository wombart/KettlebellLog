import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UpdatePrompt } from './UpdatePrompt';
import { I18nProvider, LANGUAGE_STORAGE_KEY } from '../i18n/i18n';

const mocks = vi.hoisted(() => ({
  updateServiceWorker: vi.fn(),
  needRefresh: true,
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [mocks.needRefresh, vi.fn()],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: mocks.updateServiceWorker,
  }),
}));

function renderPrompt() {
  return render(
    <I18nProvider>
      <UpdatePrompt />
    </I18nProvider>,
  );
}

beforeEach(() => {
  mocks.needRefresh = true;
  mocks.updateServiceWorker.mockClear();
});

describe('UpdatePrompt', () => {
  it('shows a localized update hint and triggers the update action', () => {
    renderPrompt();
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('A new version is available.');
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }));
    expect(mocks.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('renders the hint in German when German is active', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'de');
    renderPrompt();
    expect(screen.getByRole('status')).toHaveTextContent('Eine neue Version ist verfügbar.');
    fireEvent.click(screen.getByRole('button', { name: 'Jetzt aktualisieren' }));
    expect(mocks.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('renders nothing when no update is waiting', () => {
    mocks.needRefresh = false;
    renderPrompt();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
