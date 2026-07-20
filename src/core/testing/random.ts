import type { CubeState } from '../types';
import { solvedState } from '../state';
import { applyMoves } from '../moves';
import { scramble } from '../scramble';
import { mulberry32 } from './seededRng';

/** Deterministic scrambled states for property tests. Seeds are seedBase, seedBase+1, ... */
export function randomStates(count: number, seedBase = 1): CubeState[] {
  return Array.from({ length: count }, (_, i) =>
    applyMoves(solvedState(), scramble(mulberry32(seedBase + i))),
  );
}
