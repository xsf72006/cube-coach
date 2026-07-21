import { useEffect } from 'react';
import { CubeCanvas } from './components/CubeCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';
import { TutorialPanel } from './components/TutorialPanel';
import { useLang, useT } from './i18n';
import { useAppStore } from './store';

export function App() {
  const lang = useLang();
  const t = useT();
  const mode = useAppStore((s) => s.mode);
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'; }, [lang]);

  return (
    <div className="app-shell">
      <TopBar />
      <main className="layout">
        <ErrorBoundary fallback={<div className="canvas-fallback">{t('fallback.crashed')}</div>}>
          <CubeCanvas />
        </ErrorBoundary>
        {mode === 'tutorial' ? <TutorialPanel /> : <ExercisePanel />}
      </main>
    </div>
  );
}
