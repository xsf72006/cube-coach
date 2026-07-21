import type { CaseKey, CubeState, Move, PieceRef, ReasonKey, Step } from '../types';
import { cloneState } from '../state';
import { applyMove } from '../moves';

export interface Ctx { state: CubeState; steps: Step[] }

export function newCtx(start: CubeState): Ctx {
  return { state: cloneState(start), steps: [] };
}

export function push(
  ctx: Ctx, moves: Move[], reasonKey: ReasonKey, caseKey: CaseKey, targetPieces: PieceRef[],
): void {
  for (const move of moves) {
    ctx.state = applyMove(ctx.state, move);
    ctx.steps.push({ move, reasonKey, caseKey, targetPieces });
  }
}

export function findEdge(s: CubeState, piece: number): { slot: number; eo: number } {
  const slot = s.ep.indexOf(piece);
  return { slot, eo: s.eo[slot] };
}

export function findCorner(s: CubeState, piece: number): { slot: number; co: number } {
  const slot = s.cp.indexOf(piece);
  return { slot, co: s.co[slot] };
}

/**
 * U turns moving a piece between U-layer slots. One U move sends slot i -> (i+1) % 4
 * for both edge slots (UR,UF,UL,UB) and corner slots (URF,UFL,ULB,UBR).
 */
export function uTurns(fromUSlot: number, toUSlot: number): Move[] {
  const k = (toUSlot - fromUSlot + 4) % 4;
  return k === 0 ? [] : [{ face: 'U', turns: k as 1 | 2 | 3 }];
}
