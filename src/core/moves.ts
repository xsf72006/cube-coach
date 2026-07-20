import type { CubeState, Face, Move } from './types';
import { cloneState } from './state';

interface MoveDef { cp: number[]; co: number[]; ep: number[]; eo: number[] }

const DEFS: Record<Face, MoveDef> = {
  U: {
    cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: new Array(12).fill(0),
  },
  D: {
    cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: new Array(12).fill(0),
  },
  R: {
    cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: new Array(12).fill(0),
  },
  L: {
    cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: new Array(12).fill(0),
  },
  F: {
    cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  },
  B: {
    cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
  },
};

function applyQuarter(s: CubeState, d: MoveDef): CubeState {
  const n = cloneState(s);
  for (let i = 0; i < 8; i++) {
    n.cp[i] = s.cp[d.cp[i]];
    n.co[i] = (s.co[d.cp[i]] + d.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    n.ep[i] = s.ep[d.ep[i]];
    n.eo[i] = (s.eo[d.ep[i]] + d.eo[i]) % 2;
  }
  return n;
}

export function applyMove(s: CubeState, m: Move): CubeState {
  let out = s;
  for (let i = 0; i < m.turns; i++) out = applyQuarter(out, DEFS[m.face]);
  return out;
}

export function applyMoves(s: CubeState, ms: Move[]): CubeState {
  return ms.reduce(applyMove, s);
}

export function invertMoves(ms: Move[]): Move[] {
  return [...ms].reverse().map((m) => ({ face: m.face, turns: (4 - m.turns) as 1 | 2 | 3 }));
}

/** Parse internal notation, e.g. "R U2 F'". Never shown in UI. */
export function alg(str: string): Move[] {
  return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
    const face = tok[0] as Face;
    if (!'UDFBRL'.includes(face)) throw new Error(`bad move token: ${tok}`);
    const suffix = tok.slice(1);
    const turns = suffix === '' ? 1 : suffix === '2' ? 2 : suffix === "'" ? 3 : null;
    if (turns === null) throw new Error(`bad move token: ${tok}`);
    return { face, turns };
  });
}

export function moveToString(m: Move): string {
  return m.face + (m.turns === 1 ? '' : m.turns === 2 ? '2' : "'");
}

export function movesToString(ms: Move[]): string {
  return ms.map(moveToString).join(' ');
}
