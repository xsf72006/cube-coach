import type { CubeState } from './types';

export function solvedState(): CubeState {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: new Array(12).fill(0),
  };
}

export function cloneState(s: CubeState): CubeState {
  return { cp: [...s.cp], co: [...s.co], ep: [...s.ep], eo: [...s.eo] };
}

export function statesEqual(a: CubeState, b: CubeState): boolean {
  const eq = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  return eq(a.cp, b.cp) && eq(a.co, b.co) && eq(a.ep, b.ep) && eq(a.eo, b.eo);
}

export function isSolved(s: CubeState): boolean {
  return statesEqual(s, solvedState());
}
