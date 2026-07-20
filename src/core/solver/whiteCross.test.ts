import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { crossSolved } from './goals';
import { whiteCross } from './whiteCross';

describe('whiteCross', () => {
  it('emits no steps on an already-solved cross', () => {
    expect(whiteCross(solvedState()).steps).toEqual([]);
  });

  it('solves the cross on 200 random scrambles; steps replay to the returned state', () => {
    for (const start of randomStates(200, 1000)) {
      const { steps, state } = whiteCross(start);
      expect(crossSolved(state)).toBe(true);
      const replayed = applyMoves(start, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
      for (const st of steps) {
        expect(st.reasonKey).toMatch(/^cross\./);
        expect(st.targetPieces.length).toBeGreaterThan(0);
      }
    }
  });
});
