export type Face = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

/** turns = clockwise quarter turns (3 === counterclockwise). */
export interface Move { face: Face; turns: 1 | 2 | 3 }

export const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'] as const;

/**
 * cp[slot] = corner piece occupying that slot; co[slot] = its twist (0..2).
 * ep/eo the same for edges (eo 0..1). Piece id = its solved slot index.
 * Centers are fixed: U=yellow, D=white, F=green, B=blue, R=red, L=orange.
 */
export interface CubeState { cp: number[]; co: number[]; ep: number[]; eo: number[] }

export interface PieceRef { kind: 'edge' | 'corner'; piece: number }

export const REASON_KEYS = [
  'cross.free', 'cross.lift', 'cross.align', 'cross.tuck', 'cross.drop',
  'corner.free', 'corner.align', 'corner.insert',
  'middle.eject', 'middle.align', 'middle.insert',
  'yellowCross.setup', 'yellowCross.dance',
  'yellowEdges.align', 'yellowEdges.cycle',
  'yellowCorners.cycle',
  'orient.twist', 'orient.next', 'orient.final',
] as const;
export type ReasonKey = (typeof REASON_KEYS)[number];

/** One solver move plus what the UI needs to teach it. */
export interface Step { move: Move; reasonKey: ReasonKey; targetPieces: PieceRef[] }
