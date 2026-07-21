import type { CaseKey, CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const DANCE = "F R U R' U' F'";

export function yellowCross(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 6) throw new Error('yellowCross stuck');
    const up = [0, 1, 2, 3].map((s) => ctx.state.eo[s] === 0); // yellow faces up
    const count = up.filter(Boolean).length;
    if (count === 4) break;
    let caseKey: CaseKey = 'yellowCross.dot';
    if (count === 2) {
      // After k U turns, new slot j holds old slot (j - k). Find k matching either
      // the L-shape anchored at UL(2)+UB(3) or the line at UR(0)+UL(2).
      let setup = 0;
      for (let k = 0; k < 4; k++) {
        const rot = (j: number) => up[(j - k + 4) % 4];
        if (rot(2) && rot(3)) { setup = k; caseKey = 'yellowCross.lShape'; break; }
        if (rot(0) && rot(2)) { setup = k; caseKey = 'yellowCross.line'; break; }
      }
      if (setup > 0) {
        push(ctx, [{ face: 'U', turns: setup as 1 | 2 | 3 }], 'yellowCross.setup', caseKey, target);
      }
    }
    push(ctx, alg(DANCE), 'yellowCross.dance', caseKey, target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
