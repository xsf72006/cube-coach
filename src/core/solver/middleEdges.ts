import type { CubeState, Face, PieceRef } from '../types';
import { alg } from '../moves';
import { edgeColor } from '../stickers';
import { findEdge, newCtx, push, uTurns } from './steps';
import type { StageResult } from './whiteCross';

const MIDDLE_EDGES = [8, 9, 10, 11]; // FR, FL, BL, BR
const FACE_TO_USLOT: Partial<Record<Face, number>> = { R: 0, F: 1, L: 2, B: 3 };

// Insert the U-layer edge whose side sticker is aligned above `alignedFace`
// into E-slot `slot`. Key `${slot}:${alignedFace}`. Standard beginner inserts.
const INSERT: Record<string, string> = {
  '8:F': "U R U' R' U' F' U F", '8:R': "U' F' U F U R U' R'",   // FR
  '9:F': "U' L' U L U F U' F'", '9:L': "U F U' F' U' L' U L",   // FL
  '10:B': "U L U' L' U' B' U B", '10:L': "U' B' U B U L U' L'", // BL
  '11:B': "U' R' U R U B U' B'", '11:R': "U B U' B' U' R' U R", // BR
};

export function middleEdges(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of MIDDLE_EDGES) {
    const target: PieceRef[] = [{ kind: 'edge', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 8) throw new Error(`middleEdges stuck on edge ${piece}`);
      const { slot, eo } = findEdge(ctx.state, piece);
      if (slot === piece && eo === 0) break; // solved
      if (slot >= 8) {
        // Wrong or flipped in the E slice: eject via that slot's own insert.
        const face = edgeColor[slot][0]; // the slot's F/B face
        push(ctx, alg(INSERT[`${slot}:${face}`]), 'middle.eject', 'middle.stuck', target);
        continue;
      }
      // In the U layer. eo=0 -> first color faces U, so side sticker is c2.
      const [c1, c2] = edgeColor[piece];
      const sideColor = eo === 0 ? c2 : c1;
      push(ctx, uTurns(slot, FACE_TO_USLOT[sideColor]!), 'middle.align', 'middle.onTop', target);
      push(ctx, alg(INSERT[`${piece}:${sideColor}`]), 'middle.insert', 'middle.onTop', target);
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
