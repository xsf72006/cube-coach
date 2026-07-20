import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { yellowCrossSolved, yellowEdgesSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';

describe('yellowEdges', () => {
  it('emits no steps when yellow edges are already home', () => {
    expect(yellowEdges(solvedState()).steps).toEqual([]);
  });

  it('homes all yellow edges on 200 random scrambles, preserving the yellow cross', () => {
    for (const start of randomStates(200, 5000)) {
      const before = yellowCross(
        middleEdges(whiteCorners(whiteCross(start).state).state).state,
      ).state;
      const { steps, state } = yellowEdges(before);
      expect(yellowEdgesSolved(state)).toBe(true);
      expect(yellowCrossSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
