import { beforeEach, describe, expect, it } from 'vitest';
import { applyMove, invertMoves, scramble, solvedState, statesEqual } from '../core';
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
});
