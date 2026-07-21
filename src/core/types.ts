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

export const CASE_KEYS = [
  'cross.petal', 'cross.flippedTop', 'cross.trappedBottom', 'cross.inMiddle',
  'corner.stuckBottom', 'corner.parkedTop',
  'middle.stuck', 'middle.onTop',
  'yellowCross.dot', 'yellowCross.lShape', 'yellowCross.line',
  'yellowEdges.finalAlign', 'yellowEdges.adjacentPair', 'yellowEdges.oppositePair', 'yellowEdges.noAnchor',
  'yellowCorners.oneHome', 'yellowCorners.noneHome',
  'orient.twistCorner', 'orient.bringNext', 'orient.lastAlign',
] as const;
export type CaseKey = (typeof CASE_KEYS)[number];

/** Each situation's canonical recipe, as ordered reason keys. Steps a solver
 * skips (e.g. an already-aligned piece) simply never highlight. */
export const CASE_RECIPES: Record<CaseKey, ReasonKey[]> = {
  'cross.petal': ['cross.align', 'cross.drop'],
  'cross.flippedTop': ['cross.align', 'cross.tuck'],
  'cross.trappedBottom': ['cross.free'],
  'cross.inMiddle': ['cross.lift'],
  'corner.stuckBottom': ['corner.free'],
  'corner.parkedTop': ['corner.align', 'corner.insert'],
  'middle.stuck': ['middle.eject'],
  'middle.onTop': ['middle.align', 'middle.insert'],
  'yellowCross.dot': ['yellowCross.dance'],
  'yellowCross.lShape': ['yellowCross.setup', 'yellowCross.dance'],
  'yellowCross.line': ['yellowCross.setup', 'yellowCross.dance'],
  'yellowEdges.finalAlign': ['yellowEdges.align'],
  'yellowEdges.adjacentPair': ['yellowEdges.align', 'yellowEdges.cycle'],
  'yellowEdges.oppositePair': ['yellowEdges.align', 'yellowEdges.cycle'],
  'yellowEdges.noAnchor': ['yellowEdges.cycle'],
  'yellowCorners.oneHome': ['yellowCorners.cycle'],
  'yellowCorners.noneHome': ['yellowCorners.cycle'],
  'orient.twistCorner': ['orient.twist'],
  'orient.bringNext': ['orient.next'],
  'orient.lastAlign': ['orient.final'],
};

/** One solver move plus what the UI needs to teach it. */
export interface Step { move: Move; reasonKey: ReasonKey; caseKey: CaseKey; targetPieces: PieceRef[] }
