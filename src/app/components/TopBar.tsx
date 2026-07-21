import { useT } from '../i18n';
import { useAppStore } from '../store';

export function TopBar() {
  const t = useT();
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const lang = useAppStore((s) => s.lang);
  const setLang = useAppStore((s) => s.setLang);
  return (
    <header className="topbar">
      <span className="wordmark">Cube Coach</span>
      <nav className="tabs" aria-label="Modes">
        <button className={`tab${mode === 'exercise' ? ' active' : ''}`}
          aria-current={mode === 'exercise' ? 'page' : undefined}
          onClick={() => setMode('exercise')}>{t('tab.exercise')}</button>
        <button className={`tab${mode === 'tutorial' ? ' active' : ''}`}
          aria-current={mode === 'tutorial' ? 'page' : undefined}
          onClick={() => setMode('tutorial')}>{t('tab.tutorial')}</button>
      </nav>
      <div className="tabs" role="group" aria-label="Language">
        <button className={`tab${lang === 'en' ? ' active' : ''}`} onClick={() => setLang('en')}>EN</button>
        <button className={`tab${lang === 'zh' ? ' active' : ''}`} onClick={() => setLang('zh')}>中文</button>
      </div>
    </header>
  );
}
