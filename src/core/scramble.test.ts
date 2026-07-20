import { describe, expect, it } from 'vitest';
import { isSolved, solvedState } from './state';
import { applyMoves, invertMoves } from './moves';
import { scramble } from './scramble';
import { mulberry32 } from './testing/seededRng';
import { randomStates } from './testing/random';

describe('scramble', () => {
  it('produces 20-25 moves with no consecutive same-face moves', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ms = scramble(mulberry32(seed));
      expect(ms.length).toBeGreaterThanOrEqual(20);
      expect(ms.length).toBeLessThanOrEqual(25);
      for (let i = 1; i < ms.length; i++) expect(ms[i].face).not.toBe(ms[i - 1].face);
    }
  });

  it('is deterministic for a given rng seed', () => {
    expect(scramble(mulberry32(7))).toEqual(scramble(mulberry32(7)));
  });

  it('scramble then inverse returns to solved', () => {
    const ms = scramble(mulberry32(42));
    const s = applyMoves(applyMoves(solvedState(), ms), invertMoves(ms));
    expect(isSolved(s)).toBe(true);
  });

  it('randomStates yields distinct unsolved legal-by-construction states', () => {
    const states = randomStates(5, 100);
    expect(states.length).toBe(5);
    for (const s of states) expect(isSolved(s)).toBe(false);
    const keys = new Set(states.map((s) => JSON.stringify(s)));
    expect(keys.size).toBe(states.length);
  });
});
