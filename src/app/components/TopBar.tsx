import { useAppStore } from '../store';
import { useLang, useT } from '../i18n';

export function TopBar() {
  const t = useT();
  const lang = useLang();
  const setLang = useAppStore((s) => s.setLang);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="wordmark">Cube Coach</span>
        <nav className="tabs" aria-label="Modes">
          <button className="tab active" aria-current="page">{t('tab.exercise')}</button>
          <button className="tab" disabled title="Coming in a later update">
            {t('tab.tutorial')} · soon
          </button>
        </nav>
      </div>
      <nav className="tabs" aria-label="Language">
        <button
          className={`tab${lang === 'en' ? ' active' : ''}`}
          onClick={() => setLang('en')}
        >
          EN
        </button>
        <button
          className={`tab${lang === 'zh' ? ' active' : ''}`}
          onClick={() => setLang('zh')}
        >
          中文
        </button>
      </nav>
    </header>
  );
}
