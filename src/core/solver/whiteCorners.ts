import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { findCorner, newCtx, push, uTurns } from './steps';
import type { StageResult } from './whiteCross';

const WHITE_CORNERS = [4, 5, 6, 7]; // DFR, DLF, DBL, DRB
// Kick a corner out of D-slot `slot` up into the U layer (conjugate-safe).
const KICK: Record<number, string> = { 4: "R U R'", 5: "F U F'", 6: "L U L'", 7: "B U B'" };
// Insertion dance for home slot `piece`, applied with the corner parked above it.
const SEXY: Record<number, string> = { 4: "R U R' U'", 5: "F U F' U'", 6: "L U L' U'", 7: "B U B' U'" };

export function whiteCorners(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of WHITE_CORNERS) {
    const target: PieceRef[] = [{ kind: 'corner', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 12) throw new Error(`whiteCorners stuck on corner ${piece}`);
      const { slot, co } = findCorner(ctx.state, piece);
      if (slot === piece && co === 0) break; // solved
      if (slot >= 4) {
        push(ctx, alg(KICK[slot]), 'corner.free', 'corner.stuckBottom', target);
        continue;
      }
      if (slot !== piece - 4) push(ctx, uTurns(slot, piece - 4), 'corner.align', 'corner.parkedTop', target);
      push(ctx, alg(SEXY[piece]), 'corner.insert', 'corner.parkedTop', target);
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
