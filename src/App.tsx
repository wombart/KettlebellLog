import { useCallback, useEffect, useState } from 'react';
import { UpdatePrompt } from './app/UpdatePrompt';
import { db, type KettlebellDb } from './db/db';
import { deleteTraining, listAllTrainings } from './db/repository';
import type { Training } from './domain/types';
import { ShareView } from './features/share/ShareView';
import { HistoryView } from './features/trainings/HistoryView';
import { TrainingForm } from './features/trainings/TrainingForm';
import { I18nProvider, useI18n } from './i18n/i18n';
import type { MessageKey } from './i18n/messages.en';

type Tab = 'log' | 'history' | 'share';

const TAB_KEYS: Record<Tab, MessageKey> = {
  log: 'nav.log',
  history: 'nav.history',
  share: 'nav.share',
};

const TABS: Tab[] = ['log', 'history', 'share'];

export function App({ database = db }: { database?: KettlebellDb }) {
  return (
    <I18nProvider>
      <AppContent database={database} />
    </I18nProvider>
  );
}

function AppContent({ database }: { database: KettlebellDb }) {
  const { lang, setLang, t } = useI18n();
  const [tab, setTab] = useState<Tab>('log');
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusKey, setStatusKey] = useState<MessageKey | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listAllTrainings(database);
      setTrainings(list);
    } catch {
      // Ignore refresh failures (e.g. database closed while unmounting).
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSaved = useCallback(
    async (_saved: Training, mode: 'created' | 'updated') => {
      await refresh();
      if (mode === 'updated') {
        setEditingId(null);
        setTab('history');
        setStatusKey('common.updated');
      } else {
        setStatusKey('common.saved');
      }
    },
    [refresh],
  );

  const handleEdit = (training: Training) => {
    setEditingId(training.id);
    setStatusKey(null);
    setTab('log');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setStatusKey(null);
  };

  const handleCreateNew = () => {
    setEditingId(null);
    setStatusKey(null);
    setTab('log');
  };

  const handleDelete = async (id: string) => {
    await deleteTraining(id, database);
    await refresh();
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setStatusKey(null);
  };

  const editingTraining = editingId
    ? trainings.find((training) => training.id === editingId)
    : undefined;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>{t('app.title')}</h1>
            <p className="tagline">{t('app.tagline')}</p>
          </div>
        </div>

        <div className="language-switcher" role="group" aria-label={t('language.label')}>
          <button
            type="button"
            className="lang-button"
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            {t('language.en')}
          </button>
          <button
            type="button"
            className="lang-button"
            aria-pressed={lang === 'de'}
            onClick={() => setLang('de')}
          >
            {t('language.de')}
          </button>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map((tabId) => (
          <button
            key={tabId}
            type="button"
            className="tab-button"
            aria-current={tab === tabId ? 'page' : undefined}
            onClick={() => switchTab(tabId)}
          >
            {t(TAB_KEYS[tabId])}
          </button>
        ))}
      </nav>

      <main className="app-main">
        {statusKey && (
          <p className="status-message" role="status">
            {t(statusKey)}
          </p>
        )}

        {tab === 'log' && (
          <section className="tab-panel">
            <TrainingForm
              key={editingId ?? 'new'}
              database={database}
              editingTraining={editingTraining}
              onSaved={handleSaved}
              onCancelEdit={editingTraining ? handleCancelEdit : undefined}
            />
          </section>
        )}

        {tab === 'history' && (
          <HistoryView
            trainings={trainings}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onCreate={handleCreateNew}
          />
        )}

        {tab === 'share' && <ShareView trainings={trainings} />}
      </main>

      <UpdatePrompt />
    </div>
  );
}
