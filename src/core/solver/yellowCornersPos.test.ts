import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { alg, applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { yellowCornersPlaced, yellowEdgesSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';
import { yellowCornersPos } from './yellowCornersPos';

describe('yellowCornersPos', () => {
  it('base cycle alg fixes corner URF and leaves all edges untouched', () => {
    const s = applyMoves(solvedState(), alg("U R U' L' U R' U' L"));
    expect(s.ep).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(s.eo).toEqual(new Array(12).fill(0));
    // exactly one U-layer corner stays home: slot 0 (URF). If this assertion
    // fails, the alg anchors a different slot — rotate the CYCLE table to match
    // the slot this test reports, do not change the alg.
    const fixed = [0, 1, 2, 3].filter((i) => s.cp[i] === i && s.co[i] === 0);
    expect(fixed).toEqual([0]);
  });

  it('places all yellow corners on 200 random scrambles, preserving edges', () => {
    for (const start of randomStates(200, 6000)) {
      const before = yellowEdges(
        yellowCross(middleEdges(whiteCorners(whiteCross(start).state).state).state).state,
      ).state;
      const { steps, state } = yellowCornersPos(before);
      expect(yellowCornersPlaced(state)).toBe(true);
      expect(yellowEdgesSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
