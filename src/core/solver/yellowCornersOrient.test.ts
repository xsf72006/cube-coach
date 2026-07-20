import { describe, expect, it } from 'vitest';
import { isSolved, solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';
import { yellowCornersPos } from './yellowCornersPos';
import { yellowCornersOrient } from './yellowCornersOrient';

describe('yellowCornersOrient', () => {
  it('emits no steps on a solved cube', () => {
    expect(yellowCornersOrient(solvedState()).steps).toEqual([]);
  });

  it('finishes the cube on 200 random scrambles', () => {
    for (const start of randomStates(200, 7000)) {
      const before = yellowCornersPos(
        yellowEdges(
          yellowCross(middleEdges(whiteCorners(whiteCross(start).state).state).state).state,
        ).state,
      ).state;
      const { steps, state } = yellowCornersOrient(before);
      expect(isSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
