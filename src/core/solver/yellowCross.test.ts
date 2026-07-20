import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { f2lSolved, yellowCrossSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';

describe('yellowCross', () => {
  it('emits no steps when the yellow cross already exists', () => {
    expect(yellowCross(solvedState()).steps).toEqual([]);
  });

  it('builds the yellow cross on 200 random scrambles without breaking F2L', () => {
    for (const start of randomStates(200, 4000)) {
      const afterF2l = middleEdges(whiteCorners(whiteCross(start).state).state).state;
      const { steps, state } = yellowCross(afterF2l);
      expect(yellowCrossSolved(state)).toBe(true);
      expect(f2lSolved(state)).toBe(true);
      const replayed = applyMoves(afterF2l, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
