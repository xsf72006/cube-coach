import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useAppStore } from './store';
import '../../vendor/design-system/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(<App />);

if (new URLSearchParams(window.location.search).has('test')) {
  interface CubeTestHook {
    scramble(): void; solveNow(): void; phase(): string;
    setMode(m: 'exercise' | 'tutorial'): void; beginStage(): void;
    applyExpected(): boolean; tutorialPhase(): string;
  }
  (window as unknown as { __cubeTest: CubeTestHook }).__cubeTest = {
    scramble: () => useAppStore.getState().newScramble(),
    solveNow: () => useAppStore.getState().devSolveInstant(),
    phase: () => useAppStore.getState().phase,
    setMode: (m) => useAppStore.getState().setMode(m),
    beginStage: () => useAppStore.getState().beginStage(),
    applyExpected: () => {
      const s = useAppStore.getState();
      const step = s.tutorial.plan[s.tutorial.planIndex];
      if (!step) return false;
      s.applyUserMove(step.move);
      return true;
    },
    tutorialPhase: () => useAppStore.getState().tutorial.phase,
  };
}
