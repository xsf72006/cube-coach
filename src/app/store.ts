import { create } from 'zustand';
import {
  applyMove, hintSession, isSolved, scramble, solve, solvedState,
  type CubeState, type HintSession, type Move, type Step,
} from '../core';

export interface SolveRecord { ms: number; date: string; hints: number }
export type Phase = 'idle' | 'scrambled' | 'solving' | 'solved';

export type Lang = 'en' | 'zh';
export function defaultLang(navLang: string): Lang {
  return navLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export interface AppDeps {
  now(): number;
  random(): number;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
}

interface Persisted {
  cube: CubeState; phase: Phase; elapsedMs: number; hintsUsed: number; history: SolveRecord[];
  lang: Lang;
}

export interface AppState {
  cube: CubeState;
  phase: Phase;
  startedAt: number | null;
  elapsedMs: number;
  hintsUsed: number;
  history: SolveRecord[];
  hint: Step | null;
  /** Bumps when the canvas must repaint wholesale (scramble / restore / devSolve). */
  version: number;
  lang: Lang;
  newScramble(): void;
  applyUserMove(move: Move): void;
  requestHint(): void;
  clearHint(): void;
  tickTimer(): void;
  devSolveInstant(): void;
  setLang(lang: Lang): void;
}

const KEY = 'cube-coach:v1';
const HISTORY_LIMIT = 50;

export function personalBest(history: SolveRecord[]): number | null {
  const clean = history.filter((r) => r.hints === 0);
  return clean.length ? Math.min(...clean.map((r) => r.ms)) : null;
}

export function createAppStore(deps: AppDeps) {
  let session: HintSession = hintSession();

  const load = (): Persisted | null => {
    try {
      const raw = deps.storage.getItem(KEY);
      if (!raw) return null;
      const p = JSON.parse(raw) as Persisted;
      return Array.isArray(p?.cube?.cp) ? p : null;
    } catch {
      return null;
    }
  };
  const saved = load();

  const store = create<AppState>()((set, get) => ({
    cube: saved?.cube ?? solvedState(),
    phase: saved?.phase ?? 'idle',
    startedAt: saved && saved.phase === 'solving' ? deps.now() - saved.elapsedMs : null,
    elapsedMs: saved?.elapsedMs ?? 0,
    hintsUsed: saved?.hintsUsed ?? 0,
    history: saved?.history ?? [],
    hint: null,
    version: 0,
    lang: saved?.lang ?? defaultLang(typeof navigator !== 'undefined' ? navigator.language : 'en'),

    newScramble() {
      session = hintSession();
      const cube = scramble(deps.random).reduce(applyMove, solvedState());
      set((s) => ({
        cube, phase: 'scrambled', startedAt: null, elapsedMs: 0,
        hintsUsed: 0, hint: null, version: s.version + 1,
      }));
    },

    applyUserMove(move) {
      const s = get();
      const cube = applyMove(s.cube, move);
      if (s.phase === 'idle' || s.phase === 'solved') {
        set({ cube, hint: null }); // free play, untimed
        return;
      }
      let phase: Phase = s.phase;
      let { startedAt, elapsedMs, history } = s;
      if (phase === 'scrambled') { phase = 'solving'; startedAt = deps.now(); }
      if (phase === 'solving' && isSolved(cube)) {
        phase = 'solved';
        elapsedMs = startedAt === null ? 0 : deps.now() - startedAt;
        history = [
          { ms: elapsedMs, date: new Date(deps.now()).toISOString(), hints: s.hintsUsed },
          ...history,
        ].slice(0, HISTORY_LIMIT);
      }
      set({ cube, phase, startedAt, elapsedMs, history, hint: null });
    },

    requestHint() {
      const s = get();
      if (s.phase !== 'scrambled' && s.phase !== 'solving') return;
      const step = session.next(s.cube);
      if (step) set({ hint: step, hintsUsed: s.hintsUsed + 1 });
    },

    clearHint: () => set({ hint: null }),

    tickTimer() {
      const s = get();
      if (s.phase === 'solving' && s.startedAt !== null) {
        set({ elapsedMs: deps.now() - s.startedAt });
      }
    },

    devSolveInstant() {
      set((s) => ({ hintsUsed: Math.max(1, s.hintsUsed) }));
      for (const stage of solve(get().cube)) {
        for (const step of stage.steps) get().applyUserMove(step.move);
      }
      set((s) => ({ version: s.version + 1 }));
    },

    setLang: (lang) => set({ lang }),
  }));

  store.subscribe((s) => {
    const p: Persisted = {
      cube: s.cube, phase: s.phase, elapsedMs: s.elapsedMs,
      hintsUsed: s.hintsUsed, history: s.history, lang: s.lang,
    };
    try { deps.storage.setItem(KEY, JSON.stringify(p)); } catch { /* quota / private mode */ }
  });

  return store;
}

const memoryStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

export const useAppStore = createAppStore({
  now: () => Date.now(),
  random: Math.random,
  storage: typeof localStorage !== 'undefined' ? localStorage : memoryStorage(),
});
