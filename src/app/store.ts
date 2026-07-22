import { create } from 'zustand';
import {
  applyMove, hintSession, isSolved, scramble, solve, solvedState, STAGES,
  type CaseKey, type CubeState, type HintSession, type Move, type PieceRef, type Step,
} from '../core';

export interface SolveRecord { ms: number; date: string; hints: number }
export type Phase = 'idle' | 'scrambled' | 'solving' | 'solved';

export type Lang = 'en' | 'zh';
export function defaultLang(navLang: string): Lang {
  return navLang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export type Mode = 'exercise' | 'tutorial';
export type AssistLevel = 'guided' | 'goal' | 'solo';
export type TutorialPhase = 'intro' | 'working' | 'stageDone' | 'solvedAll';

export interface TutorialState {
  stage: number;                       // 0..6
  phase: TutorialPhase;
  levels: AssistLevel[];               // per stage
  completed: (AssistLevel | null)[];   // best completed level per stage
  plan: Step[];
  planIndex: number;
  repairing: boolean;
  deviations: number;
  prevCube: CubeState | null;          // one-level undo
  reveal: boolean;                     // goal-mode "show me"
  recap: CaseKey | null;               // situation just completed (transient, not persisted)
}

export const LEVEL_UP: Record<AssistLevel, AssistLevel | null> =
  { guided: 'goal', goal: 'solo', solo: null };
const LEVEL_RANK: Record<AssistLevel, number> = { guided: 0, goal: 1, solo: 2 };
const ASSIST_LEVELS: AssistLevel[] = ['guided', 'goal', 'solo'];
const PHASES: Phase[] = ['idle', 'scrambled', 'solving', 'solved'];

const freshTutorial = (): TutorialState => ({
  stage: 0, phase: 'intro',
  levels: Array<AssistLevel>(7).fill('guided'),
  completed: Array<AssistLevel | null>(7).fill(null),
  plan: [], planIndex: 0, repairing: false, deviations: 0, prevCube: null, reveal: false,
  recap: null,
});

function computeGuidance(cube: CubeState, stage: number) {
  const idx = STAGES.findIndex((st) => !st.goal(cube));
  if (idx === -1 || idx > stage) return { plan: [] as Step[], planIndex: 0, repairing: false };
  return { plan: STAGES[idx].solve(cube).steps, planIndex: 0, repairing: idx < stage };
}

const sameTargets = (a: PieceRef[], b: PieceRef[]): boolean =>
  a.length === b.length && a.every((p, i) => p.kind === b[i].kind && p.piece === b[i].piece);

/** The finished step's piece "landed" iff guidance moves on to different pieces. */
function landed(done: Step, next: Step | undefined): boolean {
  return !next || !sameTargets(done.targetPieces, next.targetPieces);
}

export interface AppDeps {
  now(): number;
  random(): number;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
}

interface Persisted {
  cube: CubeState; phase: Phase; elapsedMs: number; hintsUsed: number;
  history: SolveRecord[]; lang: Lang; mode: Mode;
  tutorialProgress: { stage: number; levels: AssistLevel[]; completed: (AssistLevel | null)[] };
}

function sanitize(raw: string | null): Persisted | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<Persisted>;
    const cube = p.cube;
    if (!cube || ![8, 8, 12, 12].every((n, i) =>
      Array.isArray([cube.cp, cube.co, cube.ep, cube.eo][i]) &&
      ([cube.cp, cube.co, cube.ep, cube.eo][i] as number[]).length === n)) return null;
    if (!PHASES.includes(p.phase as Phase)) return null;
    const tp = p.tutorialProgress;
    const validTp = !!tp && Number.isInteger(tp.stage) && tp.stage >= 0 && tp.stage <= 6 &&
      Array.isArray(tp.levels) && tp.levels.length === 7 &&
      tp.levels.every((l) => ASSIST_LEVELS.includes(l)) &&
      Array.isArray(tp.completed) && tp.completed.length === 7 &&
      tp.completed.every((c) => c === null || ASSIST_LEVELS.includes(c));
    return {
      cube: cube as CubeState,
      phase: p.phase as Phase,
      elapsedMs: typeof p.elapsedMs === 'number' ? p.elapsedMs : 0,
      hintsUsed: typeof p.hintsUsed === 'number' ? p.hintsUsed : 0,
      history: Array.isArray(p.history) ? p.history : [],
      lang: p.lang === 'zh' ? 'zh' : 'en',
      mode: p.mode === 'tutorial' ? 'tutorial' : 'exercise',
      tutorialProgress: validTp
        ? { stage: tp.stage, levels: [...tp.levels], completed: [...tp.completed] }
        : { stage: 0, levels: freshTutorial().levels, completed: freshTutorial().completed },
    };
  } catch {
    return null;
  }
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
  mode: Mode;
  tutorial: TutorialState;
  newScramble(): void;
  applyUserMove(move: Move): void;
  requestHint(): void;
  clearHint(): void;
  tickTimer(): void;
  devSolveInstant(): void;
  setLang(lang: Lang): void;
  setMode(mode: Mode): void;
  beginStage(): void;
  tutorialScramble(): void;
  undoMove(): void;
  setLevel(stageIdx: number, level: AssistLevel): void;
  nextStage(): void;
  restartStage(): void;
  jumpToStage(stageIdx: number): void;
  restartTutorial(): void;
  revealStep(): void;
}

export const STORAGE_KEY = 'cube-coach:v1';
const HISTORY_LIMIT = 50;

export function personalBest(history: SolveRecord[]): number | null {
  const clean = history.filter((r) => r.hints === 0);
  return clean.length ? Math.min(...clean.map((r) => r.ms)) : null;
}

export function createAppStore(deps: AppDeps) {
  let session: HintSession = hintSession();

  /** Fresh scramble with the stages before `stage` pre-solved. Re-deals when
   * the scramble already satisfies the stage's goal (real odds for the later
   * stages — ~1/8 for the yellow cross), so a drill always has work to do. */
  function dealDrillCube(stage: number): CubeState {
    for (let tries = 0; ; tries++) {
      let cube = scramble(deps.random).reduce(applyMove, solvedState());
      for (let i = 0; i < stage; i++) cube = STAGES[i].solve(cube).state;
      if (!STAGES[stage].goal(cube) || tries >= 20) return cube;
    }
  }

  let rawSaved: string | null = null;
  try { rawSaved = deps.storage.getItem(STORAGE_KEY); } catch { /* storage unavailable/broken */ }
  const saved = sanitize(rawSaved);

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
    mode: saved?.mode ?? 'exercise',
    tutorial: saved
      ? { ...freshTutorial(), stage: saved.tutorialProgress.stage,
          levels: saved.tutorialProgress.levels, completed: saved.tutorialProgress.completed }
      : freshTutorial(),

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
      if (s.mode === 'tutorial') {
        if (s.tutorial.phase !== 'working') { set({ cube, hint: null }); return; }
        const t = s.tutorial;
        let next: TutorialState;
        if (STAGES[t.stage].goal(cube)) {
          const level = t.levels[t.stage];
          const completed = [...t.completed];
          const prev = completed[t.stage];
          if (prev === null || LEVEL_RANK[level] > LEVEL_RANK[prev]) completed[t.stage] = level;
          next = { ...t, completed, phase: t.stage === 6 ? 'solvedAll' : 'stageDone',
            plan: [], planIndex: 0, prevCube: null, reveal: false, recap: null };
        } else {
          const expected = t.plan[t.planIndex];
          if (expected && expected.move.face === move.face && expected.move.turns === move.turns) {
            const planIndex = t.planIndex + 1;
            if (planIndex >= t.plan.length) {
              const g = computeGuidance(cube, t.stage);
              next = { ...t, ...g, prevCube: s.cube, reveal: false,
                recap: landed(expected, g.plan[0]) ? expected.caseKey : null };
            } else {
              next = { ...t, planIndex, prevCube: s.cube, reveal: false,
                recap: landed(expected, t.plan[planIndex]) ? expected.caseKey : null };
            }
          } else if (expected && expected.move.face === move.face && expected.move.turns === 2) {
            // Half a half turn is progress, not a deviation: a re-solve here would
            // route the piece through another case and point the arrow backwards.
            const remainder = ((2 - move.turns + 4) % 4) as 1 | 3;
            const plan = [...t.plan];
            plan[t.planIndex] = { ...expected, move: { face: move.face, turns: remainder } };
            next = { ...t, plan, prevCube: s.cube, reveal: false, recap: null };
          } else {
            next = { ...t, ...computeGuidance(cube, t.stage),
              deviations: t.deviations + 1, prevCube: s.cube, reveal: false, recap: null };
          }
        }
        set({ cube, tutorial: next, hint: null });
        return;
      }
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
    setMode: (mode) => set((s) => {
      const demote = mode === 'tutorial' && s.phase === 'solving'
        ? { phase: 'scrambled' as Phase, startedAt: null } : {};
      if (mode === 'tutorial' && s.tutorial.phase === 'working') {
        if (STAGES[s.tutorial.stage].goal(s.cube)) {
          return { mode, hint: null, ...demote,
            tutorial: { ...s.tutorial, phase: s.tutorial.stage === 6 ? 'solvedAll' as TutorialPhase : 'stageDone' as TutorialPhase,
              plan: [], planIndex: 0, prevCube: null, reveal: false, recap: null } };
        }
        return { mode, hint: null, ...demote,
          tutorial: { ...s.tutorial, ...computeGuidance(s.cube, s.tutorial.stage), prevCube: null, reveal: false, recap: null } };
      }
      return { mode, hint: null, ...demote };
    }),

    tutorialScramble() {
      session = hintSession();
      const cube = scramble(deps.random).reduce(applyMove, solvedState());
      set((s) => ({
        cube, phase: 'idle', startedAt: null, elapsedMs: 0, hint: null,
        version: s.version + 1,
        tutorial: { ...s.tutorial, ...computeGuidance(cube, s.tutorial.stage),
          phase: 'working', deviations: 0, prevCube: null, reveal: false, recap: null },
      }));
    },

    beginStage() {
      const s = get();
      if (s.tutorial.stage === 0 && isSolved(s.cube)) { get().tutorialScramble(); return; }
      if (STAGES[s.tutorial.stage].goal(s.cube)) {
        set({ tutorial: { ...s.tutorial, phase: s.tutorial.stage === 6 ? 'solvedAll' : 'stageDone' } });
        return;
      }
      set({
        tutorial: { ...s.tutorial, ...computeGuidance(s.cube, s.tutorial.stage),
          phase: 'working', deviations: 0, prevCube: null, reveal: false, recap: null },
      });
    },

    undoMove() {
      const s = get();
      const prev = s.tutorial.prevCube;
      if (s.mode !== 'tutorial' || !prev) return;
      set((st) => ({
        cube: prev, version: st.version + 1,
        tutorial: { ...st.tutorial, ...computeGuidance(prev, st.tutorial.stage),
          prevCube: null, reveal: false, recap: null },
      }));
    },

    setLevel: (stageIdx, level) => set((s) => {
      const levels = [...s.tutorial.levels];
      levels[stageIdx] = level;
      return { tutorial: { ...s.tutorial, levels } };
    }),

    nextStage: () => set((s) => ({
      tutorial: { ...s.tutorial, stage: Math.min(6, s.tutorial.stage + 1), phase: 'intro',
        plan: [], planIndex: 0, deviations: 0, prevCube: null, reveal: false, recap: null },
    })),

    restartStage() {
      session = hintSession();
      const cube = dealDrillCube(get().tutorial.stage);
      set((st) => ({
        cube, phase: 'idle', startedAt: null, elapsedMs: 0, hint: null,
        version: st.version + 1,
        tutorial: { ...st.tutorial, ...computeGuidance(cube, st.tutorial.stage),
          phase: 'working', deviations: 0, prevCube: null, reveal: false, recap: null },
      }));
    },

    jumpToStage(stageIdx) {
      if (get().tutorial.completed[stageIdx] === null) return;
      session = hintSession();
      const cube = dealDrillCube(stageIdx);
      set((st) => ({
        cube, phase: 'idle', startedAt: null, elapsedMs: 0, hint: null,
        version: st.version + 1,
        tutorial: { ...st.tutorial, stage: stageIdx, phase: 'intro',
          plan: [], planIndex: 0, deviations: 0, prevCube: null, reveal: false, recap: null },
      }));
    },

    // Back to the day-one state: solved cube at the stage-1 intro (Begin
    // re-scrambles). Best-level ticks survive.
    restartTutorial() {
      session = hintSession();
      set((s) => ({
        cube: solvedState(), phase: 'idle', startedAt: null, elapsedMs: 0, hint: null,
        version: s.version + 1,
        tutorial: { ...s.tutorial, stage: 0, phase: 'intro',
          plan: [], planIndex: 0, deviations: 0, prevCube: null, reveal: false, recap: null },
      }));
    },

    revealStep: () => set((s) => ({ tutorial: { ...s.tutorial, reveal: true } })),
  }));

  store.subscribe((s) => {
    const p: Persisted = {
      cube: s.cube, phase: s.phase, elapsedMs: s.elapsedMs, hintsUsed: s.hintsUsed,
      history: s.history, lang: s.lang, mode: s.mode,
      tutorialProgress: { stage: s.tutorial.stage, levels: s.tutorial.levels, completed: s.tutorial.completed },
    };
    try { deps.storage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* quota / private mode */ }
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
