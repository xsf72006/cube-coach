import { describe, expect, it } from 'vitest';
import { isSolved, solvedState, statesEqual } from './state';
import { alg, applyMoves, invertMoves, movesToString } from './moves';
import type { Face } from './types';

const FACES: Face[] = ['U', 'D', 'F', 'B', 'R', 'L'];

describe('moves', () => {
  it('any face applied four times is identity', () => {
    for (const face of FACES) {
      const s = applyMoves(solvedState(), alg(`${face} ${face} ${face} ${face}`));
      expect(isSolved(s), `${face}x4`).toBe(true);
    }
  });

  it('half turn equals two quarter turns', () => {
    for (const face of FACES) {
      const a = applyMoves(solvedState(), alg(`${face}2`));
      const b = applyMoves(solvedState(), alg(`${face} ${face}`));
      expect(statesEqual(a, b), face).toBe(true);
    }
  });

  it('sexy move has order 6', () => {
    let s = solvedState();
    for (let i = 0; i < 6; i++) s = applyMoves(s, alg("R U R' U'"));
    expect(isSolved(s)).toBe(true);
    s = applyMoves(solvedState(), alg("R U R' U'"));
    expect(isSolved(s)).toBe(false);
  });

  it('a sequence composed with its inverse is identity', () => {
    const seq = alg("R U2 F' D L2 B U' R2");
    const s = applyMoves(applyMoves(solvedState(), seq), invertMoves(seq));
    expect(isSolved(s)).toBe(true);
  });

  it('alg round-trips through movesToString', () => {
    const seq = alg("R U2 F' D");
    expect(movesToString(seq)).toBe("R U2 F' D");
  });
});
