import type { CubeState } from '../types';

export const crossSolved = (s: CubeState): boolean =>
  [4, 5, 6, 7].every((i) => s.ep[i] === i && s.eo[i] === 0);

export const firstLayerSolved = (s: CubeState): boolean =>
  crossSolved(s) && [4, 5, 6, 7].every((i) => s.cp[i] === i && s.co[i] === 0);

export const f2lSolved = (s: CubeState): boolean =>
  firstLayerSolved(s) && [8, 9, 10, 11].every((i) => s.ep[i] === i && s.eo[i] === 0);

export const yellowCrossSolved = (s: CubeState): boolean =>
  f2lSolved(s) && [0, 1, 2, 3].every((i) => s.eo[i] === 0);

export const yellowEdgesSolved = (s: CubeState): boolean =>
  yellowCrossSolved(s) && [0, 1, 2, 3].every((i) => s.ep[i] === i);

export const yellowCornersPlaced = (s: CubeState): boolean =>
  yellowEdgesSolved(s) && [0, 1, 2, 3].every((i) => s.cp[i] === i);
