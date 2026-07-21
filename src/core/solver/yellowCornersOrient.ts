import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { isSolved } from '../state';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const TWIST = "R' D' R D";

export function yellowCornersOrient(start: CubeState): StageResult {
  const ctx = newCtx(start);
  if (isSolved(ctx.state)) return { steps: [], state: ctx.state };
  for (let guard = 0; ; guard++) {
    if (guard > 60) throw new Error('yellowCornersOrient stuck');
    if (ctx.state.co[0] !== 0) {
      // Apply the twister in pairs: a single R' D' R D transiently swaps
      // slot 0 with the D-layer (via the R component touching UBR/DFR/DRB
      // too). Only after an even count does the permutation self-restore,
      // so stopping as soon as co[0] happens to hit 0 after an odd count
      // would leave the D layer permanently scrambled. Two applications is
      // one "unit"; a corner needs at most two units (4 total) to orient.
      const occupant: PieceRef[] = [{ kind: 'corner', piece: ctx.state.cp[0] }];
      push(ctx, alg(TWIST), 'orient.twist', 'orient.twistCorner', occupant);
      push(ctx, alg(TWIST), 'orient.twist', 'orient.twistCorner', occupant);
      continue;
    }
    if ([1, 2, 3].some((s) => ctx.state.co[s] !== 0)) {
      // U sends new.cp[0] = old.cp[3] (see moves.ts's U def), so the piece
      // rotating into URF is the one currently at slot 3, not slot 1.
      push(ctx, alg('U'), 'orient.next', 'orient.bringNext', [{ kind: 'corner', piece: ctx.state.cp[3] }]);
      continue;
    }
    // All U corners oriented: the whole cube is solved up to a U-layer rotation.
    const slotOfUR = ctx.state.ep.indexOf(0);
    const k = (4 - slotOfUR) % 4;
    if (k > 0) {
      const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
      push(ctx, [{ face: 'U', turns: k as 1 | 2 | 3 }], 'orient.final', 'orient.lastAlign', target);
    }
    if (!isSolved(ctx.state)) throw new Error('yellowCornersOrient finished unsolved');
    break;
  }
  return { steps: ctx.steps, state: ctx.state };
}
