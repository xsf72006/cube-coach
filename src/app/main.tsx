import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useAppStore } from './store';
import '../../vendor/design-system/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(<App />);

if (new URLSearchParams(window.location.search).has('test')) {
  interface CubeTestHook { scramble(): void; solveNow(): void; phase(): string }
  (window as unknown as { __cubeTest: CubeTestHook }).__cubeTest = {
    scramble: () => useAppStore.getState().newScramble(),
    solveNow: () => useAppStore.getState().devSolveInstant(),
    phase: () => useAppStore.getState().phase,
  };
}
