import type { CubeState, Face } from './types';

/** cornerColor[piece] = the piece's sticker colors in orientation order. */
export const cornerColor: [Face, Face, Face][] = [
  ['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'],
  ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B'],
];
export const edgeColor: [Face, Face][] = [
  ['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'],
  ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'],
  ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R'],
];
export const EDGE_COLORS = edgeColor;

/** cornerFacelet[slot] = the 3 absolute sticker indices of that slot. */
export const cornerFacelet: [number, number, number][] = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
export const edgeFacelet: [number, number][] = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CENTERS: [number, Face][] = [[4, 'U'], [13, 'R'], [22, 'F'], [31, 'D'], [40, 'L'], [49, 'B']];

export function toStickers(s: CubeState): Face[] {
  const st = new Array<Face>(54);
  for (const [idx, face] of CENTERS) st[idx] = face;
  for (let slot = 0; slot < 8; slot++) {
    const piece = s.cp[slot], ori = s.co[slot];
    for (let n = 0; n < 3; n++) st[cornerFacelet[slot][(n + ori) % 3]] = cornerColor[piece][n];
  }
  for (let slot = 0; slot < 12; slot++) {
    const piece = s.ep[slot], ori = s.eo[slot];
    for (let n = 0; n < 2; n++) st[edgeFacelet[slot][(n + ori) % 2]] = edgeColor[piece][n];
  }
  return st;
}

export function fromStickers(st: Face[]): CubeState {
  const cp: number[] = new Array(8).fill(-1), co: number[] = new Array(8).fill(0);
  const ep: number[] = new Array(12).fill(-1), eo: number[] = new Array(12).fill(0);
  for (let slot = 0; slot < 8; slot++) {
    const got = cornerFacelet[slot].map((i) => st[i]);
    outer: for (let piece = 0; piece < 8; piece++) {
      for (let ori = 0; ori < 3; ori++) {
        if (cornerColor[piece].every((c, n) => got[(n + ori) % 3] === c)) {
          cp[slot] = piece; co[slot] = ori; break outer;
        }
      }
    }
    if (cp[slot] < 0) throw new Error(`unrecognized corner at slot ${slot}`);
  }
  for (let slot = 0; slot < 12; slot++) {
    const got = edgeFacelet[slot].map((i) => st[i]);
    outer: for (let piece = 0; piece < 12; piece++) {
      for (let ori = 0; ori < 2; ori++) {
        if (edgeColor[piece].every((c, n) => got[(n + ori) % 2] === c)) {
          ep[slot] = piece; eo[slot] = ori; break outer;
        }
      }
    }
    if (ep[slot] < 0) throw new Error(`unrecognized edge at slot ${slot}`);
  }
  return { cp, co, ep, eo };
}
