import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { f2lSolved, firstLayerSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';

describe('middleEdges', () => {
  it('emits no steps when first two layers are solved', () => {
    expect(middleEdges(solvedState()).steps).toEqual([]);
  });

  it('completes F2L on 200 random scrambles without breaking the first layer', () => {
    for (const start of randomStates(200, 3000)) {
      const afterFirst = whiteCorners(whiteCross(start).state).state;
      const { steps, state } = middleEdges(afterFirst);
      expect(f2lSolved(state)).toBe(true);
      expect(firstLayerSolved(state)).toBe(true);
      const replayed = applyMoves(afterFirst, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
