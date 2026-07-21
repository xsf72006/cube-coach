import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { alg, applyMoves } from '../moves';
import { findCorner, findEdge, newCtx, push, uTurns } from './steps';
import { crossSolved, f2lSolved, firstLayerSolved, yellowCrossSolved, yellowEdgesSolved, yellowCornersPlaced } from './goals';

describe('solver utilities', () => {
  it('findEdge and findCorner locate pieces after moves', () => {
    const s = applyMoves(solvedState(), alg('R'));
    // R sends edge DR(4) -> FR(8) unflipped, corner DFR(4) -> URF(0) with twist
    expect(findEdge(s, 4)).toEqual({ slot: 8, eo: 0 });
    expect(findCorner(s, 4).slot).toBe(0);
  });

  it('push applies moves to ctx state and records steps with reasons', () => {
    const ctx = newCtx(solvedState());
    push(ctx, alg("R U R'"), 'cross.free', 'cross.trappedBottom', [{ kind: 'edge', piece: 4 }]);
    expect(ctx.steps.length).toBe(3);
    expect(ctx.steps[0].reasonKey).toBe('cross.free');
    expect(ctx.steps[2].move).toEqual({ face: 'R', turns: 3 });
    expect(statesEqual(ctx.state, applyMoves(solvedState(), alg("R U R'")))).toBe(true);
  });

  it('uTurns maps U-layer slot cycle UR->UF->UL->UB', () => {
    expect(uTurns(0, 0)).toEqual([]);
    expect(uTurns(0, 1)).toEqual([{ face: 'U', turns: 1 }]);
    expect(uTurns(1, 0)).toEqual([{ face: 'U', turns: 3 }]);
    expect(uTurns(0, 2)).toEqual([{ face: 'U', turns: 2 }]);
    // verify against the real move engine: a piece at UR lands at UF after one U
    const s = applyMoves(solvedState(), uTurns(0, 1));
    expect(findEdge(s, 0).slot).toBe(1);
  });

  it('goal predicates form an implication chain', () => {
    const s = solvedState();
    expect(crossSolved(s) && firstLayerSolved(s) && f2lSolved(s)).toBe(true);
    const broken = applyMoves(s, alg('D'));
    expect(crossSolved(broken)).toBe(false);
  });

  it('yellow-stage predicates discriminate correctly', () => {
    const s = solvedState();
    expect(yellowCrossSolved(s) && yellowEdgesSolved(s) && yellowCornersPlaced(s)).toBe(true);
    // U rotation keeps the yellow cross (orientations) but breaks edge/corner placement
    const turned = applyMoves(s, alg('U'));
    expect(yellowCrossSolved(turned)).toBe(true);
    expect(yellowEdgesSolved(turned)).toBe(false);
    expect(yellowCornersPlaced(turned)).toBe(false);
    // corner 3-cycle leaves all edges home but displaces corners
    const cycled = applyMoves(s, alg("U R U' L' U R' U' L"));
    expect(yellowEdgesSolved(cycled)).toBe(true);
    expect(yellowCornersPlaced(cycled)).toBe(false);
  });
});
