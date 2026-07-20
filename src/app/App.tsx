import { CubeCanvas } from './components/CubeCanvas';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';

export function App() {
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
