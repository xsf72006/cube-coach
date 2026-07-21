import { useEffect } from 'react';
import { CubeCanvas } from './components/CubeCanvas';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';
import { useLang } from './i18n';

export function App() {
  const lang = useLang();
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'; }, [lang]);

  return (
    <div className="app-shell">
      <TopBar />
      <main className="layout">
        <CubeCanvas />
        <ExercisePanel />
      </main>
    </div>
  );
}
