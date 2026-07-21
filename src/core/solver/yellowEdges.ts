import type { CaseKey, CubeState, PieceRef } from '../types';
import { alg, applyMoves } from '../moves';
import { cloneState } from '../state';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const SUNE = "R U R' U R U2 R'";

export function yellowEdges(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 8) throw new Error('yellowEdges stuck');
    let done = -1;
    let adjacentSetup = -1;
    let oppositeSetup = -1;
    for (let k = 0; k < 4; k++) {
      const sim = k === 0 ? cloneState(ctx.state)
        : applyMoves(ctx.state, [{ face: 'U', turns: k as 1 | 2 | 3 }]);
      const matched = [0, 1, 2, 3].filter((s) => sim.ep[s] === s);
      if (matched.length === 4) { done = k; break; }
      // Adjacent pair (UL+UB): ready for Sune to finish the job directly.
      if (matched.length === 2 && matched.includes(2) && matched.includes(3)) adjacentSetup = k;
      // Opposite pair (UR+UL): no adjacent setup exists yet, so align here first;
      // Sune converts this into the adjacent case for the next guard iteration.
      if (matched.length === 2 && matched.includes(0) && matched.includes(2)) oppositeSetup = k;
    }
    if (done >= 0) {
      if (done > 0) push(ctx, [{ face: 'U', turns: done as 1 | 2 | 3 }], 'yellowEdges.align', 'yellowEdges.finalAlign', target);
      break;
    }
    const setup = adjacentSetup >= 0 ? adjacentSetup : oppositeSetup;
    const caseKey: CaseKey = adjacentSetup >= 0 ? 'yellowEdges.adjacentPair'
      : oppositeSetup >= 0 ? 'yellowEdges.oppositePair' : 'yellowEdges.noAnchor';
    if (setup > 0) {
      push(ctx, [{ face: 'U', turns: setup as 1 | 2 | 3 }], 'yellowEdges.align', caseKey, target);
    }
    // If neither anchor was found (setup stays -1, e.g. a max-one-matched
    // 3-cycle pattern has no adjacent/opposite pair to align on), we fall
    // through and apply Sune unaligned anyway: it deliberately re-shuffles
    // the U layer into a pattern the next guard iteration CAN anchor on.
    // The guard counter bounds how many such unaligned attempts are allowed.
    push(ctx, alg(SUNE), 'yellowEdges.cycle', caseKey, target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
