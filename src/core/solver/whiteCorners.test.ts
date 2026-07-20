import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { crossSolved, firstLayerSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';

describe('whiteCorners', () => {
  it('emits no steps on a solved first layer', () => {
    expect(whiteCorners(solvedState()).steps).toEqual([]);
  });

  it('completes the first layer on 200 random scrambles without breaking the cross', () => {
    for (const start of randomStates(200, 2000)) {
      const afterCross = whiteCross(start).state;
      const { steps, state } = whiteCorners(afterCross);
      expect(firstLayerSolved(state)).toBe(true);
      expect(crossSolved(state)).toBe(true);
      const replayed = applyMoves(afterCross, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
