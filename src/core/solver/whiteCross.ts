import type { CubeState, Face, PieceRef, Step } from '../types';
import { alg } from '../moves';
import { findEdge, newCtx, push, uTurns } from './steps';

export interface StageResult { steps: Step[]; state: CubeState }

const WHITE_EDGES = [5, 4, 7, 6]; // DF, DR, DB, DL (green, red, blue, orange)
const HOME_FACE: Record<number, Face> = { 4: 'R', 5: 'F', 6: 'L', 7: 'B' };

// E-slice lift to a U-layer petal (white facing up). Key `${slot}:${eo}`.
// eo=0 means white faces the slot's F/B side; eo=1 the R/L side.
// Each is a conjugate f X f' so everything but the lifted edge is restored.
const LIFT: Record<string, string> = {
  '8:0': "R U R'", '8:1': "F' U' F",   // FR
  '9:0': "L' U' L", '9:1': "F U F'",   // FL
  '10:0': "L U L'", '10:1': "B' U' B", // BL
  '11:0': "R' U' R", '11:1': "B U B'", // BR
};

export function whiteCross(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of WHITE_EDGES) {
    const target: PieceRef[] = [{ kind: 'edge', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 8) throw new Error(`whiteCross stuck on edge ${piece}`);
      const { slot, eo } = findEdge(ctx.state, piece);
      if (slot === piece && eo === 0) break; // solved
      if (slot >= 4 && slot <= 7) {
        // Wrong/flipped in the D layer: half-turn it up to the U layer.
        push(ctx, alg(`${HOME_FACE[slot]}2`), 'cross.free', 'cross.trappedBottom', target);
      } else if (slot >= 8) {
        push(ctx, alg(LIFT[`${slot}:${eo}`]), 'cross.lift', 'cross.inMiddle', target);
      } else if (eo === 0) {
        // Petal: align above home center, then drop in with a half turn.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', 'cross.petal', target);
        push(ctx, alg(`${HOME_FACE[piece]}2`), 'cross.drop', 'cross.petal', target);
      } else {
        // Flipped in the U layer: park it over its own home column, tuck into E slice.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', 'cross.flippedTop', target);
        push(ctx, alg(HOME_FACE[piece]), 'cross.tuck', 'cross.flippedTop', target);
      }
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
