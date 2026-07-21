import type { CaseKey, CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

// CYCLE[anchor] keeps U-corner slot `anchor` fixed and 3-cycles the others.
// Variants are y-rotation conjugates of the base alg (letter substitution R->F->L->B).
const CYCLE: Record<number, string> = {
  0: "U R U' L' U R' U' L",
  1: "U F U' B' U F' U' B",
  2: "U L U' R' U L' U' R",
  3: "U B U' F' U B' U' F",
};

export function yellowCornersPos(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'corner', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 8) throw new Error('yellowCornersPos stuck');
    const fixed = [0, 1, 2, 3].filter((s) => ctx.state.cp[s] === s);
    if (fixed.length === 4) break;
    const anchor = fixed.length === 1 ? fixed[0] : 0;
    const caseKey: CaseKey = fixed.length === 1 ? 'yellowCorners.oneHome' : 'yellowCorners.noneHome';
    push(ctx, alg(CYCLE[anchor]), 'yellowCorners.cycle', caseKey, target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
