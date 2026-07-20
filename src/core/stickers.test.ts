import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from './state';
import { alg, applyMoves } from './moves';
import { fromStickers, toStickers } from './stickers';

describe('stickers', () => {
  it('solved cube shows nine of each color in face blocks', () => {
    const st = toStickers(solvedState());
    expect(st.length).toBe(54);
    const order = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
    order.forEach((face, fi) => {
      for (let i = 0; i < 9; i++) expect(st[fi * 9 + i]).toBe(face);
    });
  });

  it('after F: U bottom row shows L color, D top row shows R color', () => {
    const st = toStickers(applyMoves(solvedState(), alg('F')));
    expect(st.slice(6, 9)).toEqual(['L', 'L', 'L']);
    expect(st.slice(27, 30)).toEqual(['R', 'R', 'R']);
  });

  it('round-trips cubie state through stickers on random-ish sequences', () => {
    const s = applyMoves(solvedState(), alg("R U2 F' L D B2 U R' F D2 L' B"));
    expect(statesEqual(fromStickers(toStickers(s)), s)).toBe(true);
  });
});
