import { useEffect } from 'react';
import { CubeCanvas } from './components/CubeCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';
import { TutorialPanel } from './components/TutorialPanel';
import { UI_STRINGS, useLang, useT } from './i18n';
import { STORAGE_KEY, useAppStore } from './store';

export function App() {
  const lang = useLang();
  const t = useT();
  const mode = useAppStore((s) => s.mode);
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = UI_STRINGS[lang]['app.title'];
  }, [lang]);

  return (
    <div className="app-shell">
      <TopBar />
      <main className="layout">
        <ErrorBoundary fallback={
          <div className="canvas-fallback">
            <p>{t('fallback.crashed')}</p>
            <button className="btn-secondary" onClick={() => { localStorage.removeItem(STORAGE_KEY); location.reload(); }}>
              {t('btn.resetCube')}
            </button>
          </div>
        }>
          <CubeCanvas />
        </ErrorBoundary>
        {mode === 'tutorial' ? <TutorialPanel /> : <ExercisePanel />}
      </main>
    </div>
  );
}
