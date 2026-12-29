import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/i18n';

export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        window.setInterval(() => {
          void registration.update();
        }, 60 * 60 * 1000);
      }
    },
  });

  if (!needRefresh) {
    return null;
  }

  return (
    <div className="update-prompt" role="status">
      <span>{t('update.available')}</span>
      <button
        type="button"
        className="primary small"
        onClick={() => {
          void updateServiceWorker(true);
        }}
      >
        {t('update.action')}
      </button>
    </div>
  );
}
