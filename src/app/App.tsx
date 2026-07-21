import { useEffect } from 'react';
import { CubeCanvas } from './components/CubeCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';
import { useLang, useT } from './i18n';

export function App() {
  const lang = useLang();
  const t = useT();
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'; }, [lang]);

  return (
    <div className="app-shell">
      <TopBar />
      <main className="layout">
        <ErrorBoundary fallback={<div className="canvas-fallback">{t('fallback.crashed')}</div>}>
          <CubeCanvas />
        </ErrorBoundary>
        <ExercisePanel />
      </main>
    </div>
  );
}
