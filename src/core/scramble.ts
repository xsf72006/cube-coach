import type { Face, Move } from './types';

const FACES: Face[] = ['U', 'D', 'F', 'B', 'R', 'L'];

/** Random-move scramble: 20-25 moves, never the same face twice in a row (spec). */
export function scramble(rng: () => number, length = 20 + Math.floor(rng() * 6)): Move[] {
  const moves: Move[] = [];
  let prev: Face | null = null;
  while (moves.length < length) {
    const face = FACES[Math.floor(rng() * 6)];
    if (face === prev) continue;
    moves.push({ face, turns: (1 + Math.floor(rng() * 3)) as 1 | 2 | 3 });
    prev = face;
  }
  return moves;
}
