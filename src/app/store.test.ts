import { beforeEach, describe, expect, it } from 'vitest';
import {
  alg, applyMove, applyMoves, invertMoves, isSolved, scramble, solvedState, statesEqual,
  STAGES, type Move,
} from '../core';
import { mulberry32 } from '../core/testing/seededRng';
import { createAppStore, personalBest, type AppDeps } from './store';

function fakeDeps(seed = 7): AppDeps & { advance(ms: number): void } {
  let t = 1_000_000;
  const mem = new Map<string, string>();
  return {
    now: () => t,
    random: mulberry32(seed),
    storage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    },
    advance: (ms) => { t += ms; },
  };
}

describe('app store', () => {
  let deps: ReturnType<typeof fakeDeps>;
  beforeEach(() => { deps = fakeDeps(); });

  it('newScramble produces an unsolved cube, resets hints, bumps version', () => {
    const store = createAppStore(deps);
    const v0 = store.getState().version;
    store.getState().newScramble();
    const s = store.getState();
    expect(s.phase).toBe('scrambled');
    expect(statesEqual(s.cube, solvedState())).toBe(false);
    expect(s.hintsUsed).toBe(0);
    expect(s.version).toBe(v0 + 1);
    // deterministic: the cube equals the scramble from the same seed
    const expected = scramble(mulberry32(7)).reduce(applyMove, solvedState());
    expect(statesEqual(s.cube, expected)).toBe(true);
  });

  it('timer starts on the first move, stops on solved, records the solve', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    const moves = invertMoves(scramble(mulberry32(7)));
    deps.advance(5_000); // idle gap before starting must not count
    store.getState().applyUserMove(moves[0]);
    expect(store.getState().phase).toBe('solving');
    deps.advance(42_000);
    for (const m of moves.slice(1)) store.getState().applyUserMove(m);
    const s = store.getState();
    expect(s.phase).toBe('solved');
    expect(s.elapsedMs).toBe(42_000);
    expect(s.history[0]).toMatchObject({ ms: 42_000, hints: 0 });
  });

  it('hints advance toward the solution; hinted solves are excluded from PB', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    for (let i = 0; i < 400 && store.getState().phase !== 'solved'; i++) {
      store.getState().requestHint();
      const hint = store.getState().hint;
      expect(hint).not.toBeNull();
      store.getState().applyUserMove(hint!.move);
    }
    const s = store.getState();
    expect(s.phase).toBe('solved');
    expect(s.history[0].hints).toBeGreaterThan(0);
    expect(personalBest(s.history)).toBeNull(); // no clean solve yet
  });

  it('personalBest picks the fastest hint-free solve only', () => {
    expect(personalBest([
      { ms: 90_000, date: 'd', hints: 2 },
      { ms: 120_000, date: 'd', hints: 0 },
      { ms: 150_000, date: 'd', hints: 0 },
    ])).toBe(120_000);
    expect(personalBest([])).toBeNull();
  });

  it('persists and restores across store instances (timer paused while closed)', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    const moves = invertMoves(scramble(mulberry32(7)));
    store.getState().applyUserMove(moves[0]);
    deps.advance(10_000);
    store.getState().tickTimer();
    const before = store.getState();

    deps.advance(999_999); // "closed tab" gap
    const restored = createAppStore(deps).getState();
    expect(statesEqual(restored.cube, before.cube)).toBe(true);
    expect(restored.phase).toBe('solving');
    expect(restored.elapsedMs).toBe(before.elapsedMs); // gap did not count
  });

  it('devSolveInstant drives the same reducer to solved', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    store.getState().devSolveInstant();
    expect(store.getState().phase).toBe('solved');
    expect(store.getState().history.length).toBe(1);
    expect(store.getState().history[0].hints).toBeGreaterThan(0);
  });

  it('switching to tutorial mid-solve pauses exercise timing', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    const moves = invertMoves(scramble(mulberry32(7)));
    store.getState().applyUserMove(moves[0]);
    expect(store.getState().phase).toBe('solving');
    const historyBefore = store.getState().history;

    store.getState().setMode('tutorial');
    const s = store.getState();
    expect(s.phase).toBe('scrambled');
    expect(s.startedAt).toBeNull();
    expect(s.history).toBe(historyBefore);
  });
});

describe('tutorial machine', () => {
  let deps: ReturnType<typeof fakeDeps>;
  beforeEach(() => { deps = fakeDeps(); });

  function tutorialStore() {
    const d = fakeDeps(11);
    const store = createAppStore(d);
    store.getState().setMode('tutorial');
    return { store, d };
  }
  /** Drive the current stage to completion by following the plan. */
  function followPlan(store: ReturnType<typeof createAppStore>, bound = 300): number {
    let moves = 0;
    while (store.getState().tutorial.phase === 'working' && moves < bound) {
      const t = store.getState().tutorial;
      const step = t.plan[t.planIndex];
      expect(step, 'plan exhausted while working').toBeDefined();
      store.getState().applyUserMove(step!.move);
      moves++;
    }
    return moves;
  }

  it('begin at stage 0 on a solved cube scrambles without touching timer or history', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    const s = store.getState();
    expect(s.tutorial.phase).toBe('working');
    expect(s.tutorial.plan.length).toBeGreaterThan(0);
    expect(s.history.length).toBe(0);
    expect(s.startedAt).toBeNull();
    expect(s.phase).toBe('idle');
  });

  it('following the plan completes stage 1 cleanly and records the level', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);
    const t = store.getState().tutorial;
    expect(t.phase).toBe('stageDone');
    expect(t.completed[0]).toBe('guided');
    expect(t.deviations).toBe(0);
  });

  it('a wrong move recomputes guidance and counts a deviation; undo restores', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    const before = store.getState().cube;
    const expected = store.getState().tutorial.plan[0].move;
    const wrong: Move = { face: expected.face === 'U' ? 'D' : 'U', turns: 1 };
    store.getState().applyUserMove(wrong);
    expect(store.getState().tutorial.deviations).toBe(1);
    store.getState().undoMove();
    expect(statesEqual(store.getState().cube, before)).toBe(true);
    expect(store.getState().tutorial.prevCube).toBeNull();
  });

  it('breaking an earlier stage flips guidance into repair mode', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);               // stage 0 done
    store.getState().nextStage();
    store.getState().beginStage();   // stage 1 working
    store.getState().applyUserMove({ face: 'D', turns: 1 }); // breaks the white cross
    const t = store.getState().tutorial;
    expect(t.repairing).toBe(true);
    expect(t.plan[0].reasonKey.startsWith('cross.')).toBe(true);
  });

  it('re-entering tutorial after a detour through exercise mode recomputes the plan', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    store.getState().setMode('exercise');
    store.getState().newScramble(); // changes the cube out from under the stale plan
    store.getState().setMode('tutorial');
    const t = store.getState().tutorial;
    expect(t.phase).toBe('working');
    expect(t.plan.length).toBeGreaterThan(0);
    store.getState().applyUserMove(t.plan[0].move);
    expect(store.getState().tutorial.deviations).toBe(0);
  });

  it('walks all seven stages to a fully solved cube', () => {
    const { store } = tutorialStore();
    let total = 0;
    for (let stage = 0; stage < 7; stage++) {
      store.getState().beginStage();
      total += followPlan(store, 600);
      if (stage < 6) store.getState().nextStage();
    }
    expect(store.getState().tutorial.phase).toBe('solvedAll');
    expect(isSolved(store.getState().cube)).toBe(true);
    expect(total).toBeGreaterThan(20);
  });

  it('restartStage re-scrambles with earlier stages pre-solved and stays on the stage', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);               // stage 0 done
    store.getState().nextStage();
    store.getState().beginStage();   // stage 1 working
    store.getState().restartStage();
    const s = store.getState();
    expect(s.tutorial.stage).toBe(1);
    expect(s.tutorial.phase).toBe('working');
    expect(s.tutorial.deviations).toBe(0);
    expect(s.tutorial.repairing).toBe(false);
    expect(STAGES[0].goal(s.cube)).toBe(true); // fresh cube arrives ready for this stage
    expect(s.tutorial.plan.length).toBeGreaterThan(0);
    followPlan(store);               // the drill is completable
    expect(store.getState().tutorial.phase).toBe('stageDone');
  });

  it('restartStage from the stage-done screen re-drills the same stage', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);               // stage 0 → stageDone
    expect(store.getState().tutorial.phase).toBe('stageDone');
    store.getState().restartStage();
    const s = store.getState();
    expect(s.tutorial.phase).toBe('working');
    expect(s.tutorial.stage).toBe(0);
    expect(s.tutorial.plan.length).toBeGreaterThan(0);
    followPlan(store);               // the redo is completable too
    expect(store.getState().tutorial.phase).toBe('stageDone');
  });

  it('restartTutorial mid-run returns to the day-one state but keeps the ticks', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);
    store.getState().nextStage();
    store.getState().beginStage();
    store.getState().restartTutorial();
    const s = store.getState();
    expect(s.tutorial.stage).toBe(0);
    expect(s.tutorial.phase).toBe('intro');
    expect(statesEqual(s.cube, solvedState())).toBe(true);
    expect(s.tutorial.completed[0]).toBe('guided'); // best-level ticks survive
    store.getState().beginStage();   // Begin re-scrambles, exactly like day one
    expect(store.getState().tutorial.phase).toBe('working');
    expect(statesEqual(store.getState().cube, solvedState())).toBe(false);
  });

  it('jumpToStage returns to a completed stage with a drill-ready cube', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    followPlan(store);               // stage 0 ✓
    store.getState().nextStage();
    store.getState().beginStage();
    followPlan(store);               // stage 1 ✓
    store.getState().nextStage();    // at stage 2 intro
    store.getState().jumpToStage(0);
    const s = store.getState();
    expect(s.tutorial.stage).toBe(0);
    expect(s.tutorial.phase).toBe('intro');
    expect(s.tutorial.completed[1]).toBe('guided'); // ticks intact
    expect(STAGES[0].goal(s.cube)).toBe(false);     // something to drill
    store.getState().beginStage();
    expect(store.getState().tutorial.phase).toBe('working');
    followPlan(store);
    expect(store.getState().tutorial.phase).toBe('stageDone');
  });

  it('jumpToStage ignores stages that are not completed', () => {
    const { store } = tutorialStore();
    store.getState().beginStage();
    const before = store.getState();
    store.getState().jumpToStage(3);
    expect(store.getState()).toBe(before); // untouched
  });

  it('a drill cube never arrives with the stage already solved', () => {
    // Hunt a seed whose first deal would satisfy the yellow-cross goal after
    // pre-solving the earlier stages (~1/8 odds), then check the dealer re-deals.
    let seed = -1;
    for (let c = 0; c < 2000; c++) {
      let cube = scramble(mulberry32(c)).reduce(applyMove, solvedState());
      for (let i = 0; i < 3; i++) cube = STAGES[i].solve(cube).state;
      if (STAGES[3].goal(cube)) { seed = c; break; }
    }
    expect(seed).toBeGreaterThanOrEqual(0);
    const store = createAppStore(fakeDeps(seed));
    store.getState().setMode('tutorial');
    store.setState((st) => ({ tutorial: { ...st.tutorial, stage: 3 } }));
    store.getState().restartStage();
    const s = store.getState();
    expect(STAGES[3].goal(s.cube)).toBe(false);
    expect(s.tutorial.plan.length).toBeGreaterThan(0);
  });

  it('persists tutorial progress and language; rejects a garbage phase blob', () => {
    const d = fakeDeps(12);
    const store = createAppStore(d);
    store.getState().setLang('zh');
    store.getState().setMode('tutorial');
    store.getState().beginStage();
    store.getState().setLevel(0, 'goal');
    const restored = createAppStore(d).getState();
    expect(restored.lang).toBe('zh');
    expect(restored.mode).toBe('tutorial');
    expect(restored.tutorial.levels[0]).toBe('goal');
    expect(restored.tutorial.phase).toBe('intro'); // plan is never persisted

    d.storage.setItem('cube-coach:v1', JSON.stringify({ cube: { cp: [0] }, phase: 'exploded' }));
    const fresh = createAppStore(d).getState();
    expect(fresh.phase).toBe('idle'); // sanitize rejected the blob wholesale
  });

  it('sets a recap when a piece lands home and clears it at stage completion', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2 R2')) });
    store.getState().beginStage();
    const t0 = store.getState().tutorial;
    expect(t0.phase).toBe('working');
    expect(t0.recap).toBeNull();
    expect(t0.plan.length).toBe(2); // two petals, both already aligned: drop, drop
    store.getState().applyUserMove(t0.plan[0].move); // first edge lands home
    expect(store.getState().tutorial.recap).toBe('cross.petal');
    store.getState().applyUserMove(store.getState().tutorial.plan[1].move); // stage done
    const t1 = store.getState().tutorial;
    expect(t1.phase).toBe('stageDone');
    expect(t1.recap).toBeNull();
  });

  it('a deviation clears the recap', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2 R2')) });
    store.getState().beginStage();
    store.getState().applyUserMove(store.getState().tutorial.plan[0].move);
    expect(store.getState().tutorial.recap).toBe('cross.petal');
    store.getState().applyUserMove({ face: 'U', turns: 1 }); // off-plan
    expect(store.getState().tutorial.recap).toBeNull();
    expect(store.getState().tutorial.deviations).toBe(1);
  });

  it('a quarter turn toward a half-turn step is progress, not a deviation', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2')) });
    store.getState().beginStage();
    const t0 = store.getState().tutorial;
    expect(t0.plan[t0.planIndex].move).toEqual({ face: 'F', turns: 2 });
    store.getState().applyUserMove({ face: 'F', turns: 1 });
    const t1 = store.getState().tutorial;
    expect(t1.deviations).toBe(0);
    expect(t1.recap).toBeNull();
    expect(t1.plan[t1.planIndex].move).toEqual({ face: 'F', turns: 1 }); // remainder, same direction
    expect(t1.plan[t1.planIndex].caseKey).toBe('cross.petal'); // card stays on the same situation
    store.getState().applyUserMove({ face: 'F', turns: 1 });
    expect(store.getState().tutorial.phase).toBe('stageDone');
  });

  it('a half turn started counterclockwise guides the remainder counterclockwise', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2')) });
    store.getState().beginStage();
    store.getState().applyUserMove({ face: 'F', turns: 3 });
    const t1 = store.getState().tutorial;
    expect(t1.deviations).toBe(0);
    expect(t1.plan[t1.planIndex].move).toEqual({ face: 'F', turns: 3 });
    store.getState().applyUserMove({ face: 'F', turns: 3 });
    expect(store.getState().tutorial.phase).toBe('stageDone');
  });

  it('an undo clears the recap', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2 R2')) });
    store.getState().beginStage();
    store.getState().applyUserMove(store.getState().tutorial.plan[0].move);
    expect(store.getState().tutorial.recap).toBe('cross.petal');
    store.getState().undoMove();
    expect(store.getState().tutorial.recap).toBeNull();
    expect(store.getState().tutorial.phase).toBe('working');
  });
});
